const crypto = require('crypto');
const path = require('path');
const { DATA_DIR, LANGUAGE_NAMES } = require('../config/env');
const { readJsonFile, writeJsonFile } = require('../utils/storage');
const { hashPassword, verifyPassword, signToken } = require('../utils/crypto');

function getUsersFile(dataDir = DATA_DIR) {
    return path.join(dataDir, 'users.json');
}

function getChatsFile(dataDir = DATA_DIR) {
    return path.join(dataDir, 'chats.json');
}

function normalizePhone(phone) {
    return String(phone || '').replace(/\D/g, '');
}

function toPublicUser(user) {
    if (!user) return null;
    const { passwordHash, ...safeUser } = user;
    return safeUser;
}

function registerUser({ name, phone, password, language = 'en', location = '', soilType = '' }, dataDir = DATA_DIR) {
    const cleanName = String(name || '').trim();
    const cleanPhone = normalizePhone(phone);
    const cleanPassword = String(password || '');
    const cleanLanguage = LANGUAGE_NAMES[language] ? language : 'en';
    const cleanLocation = String(location || '').trim().slice(0, 120);
    const cleanSoilType = String(soilType || '').trim().slice(0, 40);

    if (cleanName.length < 2) {
        const err = new Error('Name must be at least 2 characters.');
        err.statusCode = 400;
        throw err;
    }
    if (cleanPhone.length !== 10) {
        const err = new Error('Please enter a valid 10-digit mobile number.');
        err.statusCode = 400;
        throw err;
    }
    if (cleanPassword.length < 4) {
        const err = new Error('Password or PIN must be at least 4 characters.');
        err.statusCode = 400;
        throw err;
    }

    const usersFile = getUsersFile(dataDir);
    const users = readJsonFile(usersFile, []);
    if (users.some(u => u.phone === cleanPhone)) {
        const err = new Error('An account with this mobile number already exists.');
        err.statusCode = 409;
        throw err;
    }

    const newUser = {
        id: crypto.randomUUID(),
        name: cleanName,
        phone: cleanPhone,
        passwordHash: hashPassword(cleanPassword),
        language: cleanLanguage,
        location: cleanLocation,
        soilType: cleanSoilType,
        createdAt: new Date().toISOString()
    };

    users.push(newUser);
    writeJsonFile(usersFile, users);

    const publicUser = toPublicUser(newUser);
    const token = signToken({ sub: newUser.id, phone: newUser.phone });
    return { user: publicUser, token };
}

function authenticateUser({ phone, password }, dataDir = DATA_DIR) {
    const cleanPhone = normalizePhone(phone);
    const cleanPassword = String(password || '');

    if (cleanPhone.length !== 10 || !cleanPassword) {
        const err = new Error('Valid 10-digit mobile number and password are required.');
        err.statusCode = 400;
        throw err;
    }

    const users = readJsonFile(getUsersFile(dataDir), []);
    const user = users.find(u => u.phone === cleanPhone);
    if (!user || !verifyPassword(cleanPassword, user.passwordHash)) {
        const err = new Error('Invalid mobile number or password.');
        err.statusCode = 401;
        throw err;
    }

    const token = signToken({ sub: user.id, phone: user.phone });
    return { user: toPublicUser(user), token };
}

function getUserById(userId, dataDir = DATA_DIR) {
    const users = readJsonFile(getUsersFile(dataDir), []);
    const user = users.find(u => u.id === userId);
    return toPublicUser(user);
}

function updateUserProfile(userId, updates, dataDir = DATA_DIR) {
    const usersFile = getUsersFile(dataDir);
    const users = readJsonFile(usersFile, []);
    const idx = users.findIndex(u => u.id === userId);
    if (idx === -1) {
        const err = new Error('User not found.');
        err.statusCode = 404;
        throw err;
    }

    const target = users[idx];
    if (typeof updates.name === 'string' && updates.name.trim().length >= 2) {
        target.name = updates.name.trim().slice(0, 80);
    }
    if (typeof updates.language === 'string' && LANGUAGE_NAMES[updates.language]) {
        target.language = updates.language;
    }
    if (typeof updates.location === 'string') {
        target.location = updates.location.trim().slice(0, 120);
    }
    if (typeof updates.soilType === 'string') {
        target.soilType = updates.soilType.trim().slice(0, 40);
    }

    users[idx] = target;
    writeJsonFile(usersFile, users);
    return toPublicUser(target);
}

function getUserChats(userId, dataDir = DATA_DIR) {
    const allChats = readJsonFile(getChatsFile(dataDir), {});
    return Array.isArray(allChats[userId]) ? allChats[userId] : [];
}

function appendUserChat(userId, userText, botReply, dataDir = DATA_DIR) {
    const chatsFile = getChatsFile(dataDir);
    const allChats = readJsonFile(chatsFile, {});
    const userChats = Array.isArray(allChats[userId]) ? allChats[userId] : [];
    const now = new Date().toISOString();

    userChats.push(
        { role: 'user', text: userText, createdAt: now },
        { role: 'model', text: botReply, createdAt: now }
    );

    allChats[userId] = userChats.slice(-40);
    writeJsonFile(chatsFile, allChats);
    return allChats[userId];
}

function clearUserChats(userId, dataDir = DATA_DIR) {
    const chatsFile = getChatsFile(dataDir);
    const allChats = readJsonFile(chatsFile, {});
    delete allChats[userId];
    writeJsonFile(chatsFile, allChats);
}

module.exports = {
    registerUser,
    authenticateUser,
    getUserById,
    updateUserProfile,
    getUserChats,
    appendUserChat,
    clearUserChats
};
