
const crypto = require('crypto');
const path = require('path');

const { DATA_DIR, LANGUAGE_NAMES } = require('../config/env');
const { readJsonFile, writeJsonFile } = require('../utils/storage');
const { hashPassword, verifyPassword, signToken } = require('../utils/crypto');

let supabaseClient = null;

function getSupabase() {
    if (!supabaseClient) {
        supabaseClient = require('../config/supabase');
    }
    return supabaseClient;
}

function getUsersFile(dataDir = DATA_DIR) {
    return path.join(dataDir, 'users.json');
}

function getChatsFile(dataDir = DATA_DIR) {
    return path.join(dataDir, 'chats.json');
}

function normalizePhone(phone) {
    return String(phone || '').replace(/\D/g, '');
}

function createError(message, statusCode) {
    const error = new Error(message);
    error.statusCode = statusCode;
    return error;
}

function toPublicUser(user) {
    if (!user) return null;

    const {
        passwordHash,
        password_hash,
        soil_type,
        created_at,
        ...safeUser
    } = user;

    return {
        ...safeUser,
        soilType: soil_type ?? safeUser.soilType,
        createdAt: created_at ?? safeUser.createdAt
    };
}

function validateRegistration({ name, phone, password }) {
    const cleanName = String(name || '').trim();
    const cleanPhone = normalizePhone(phone);
    const cleanPassword = String(password || '');

    if (cleanName.length < 2) {
        throw createError('Name must be at least 2 characters.', 400);
    }

    if (cleanPhone.length !== 10) {
        throw createError('Please enter a valid 10-digit mobile number.', 400);
    }

    if (cleanPassword.length < 4) {
        throw createError('Password or PIN must be at least 4 characters.', 400);
    }

    return { cleanName, cleanPhone, cleanPassword };
}

// Passing dataDir explicitly selects local JSON storage for automated tests.
// Production calls omit dataDir and use Supabase.

function registerUser(input, dataDir) {
    const { cleanName, cleanPhone, cleanPassword } = validateRegistration(input);

    const cleanLanguage = LANGUAGE_NAMES[input.language] ? input.language : 'en';
    const cleanLocation = String(input.location || '').trim().slice(0, 120);
    const cleanSoilType = String(input.soilType || '').trim().slice(0, 40);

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

    const token = signToken({ sub: newUser.id, phone: newUser.phone });

    if (dataDir !== undefined) {
        const usersFile = getUsersFile(dataDir);
        const users = readJsonFile(usersFile, []);

        if (users.some(user => user.phone === cleanPhone)) {
            throw createError('An account with this mobile number already exists.', 409);
        }

        users.push(newUser);
        writeJsonFile(usersFile, users);

        return { user: toPublicUser(newUser), token };
    }

    return registerUserInSupabase(newUser);
}

async function registerUserInSupabase(user) {
    const supabase = getSupabase();

    const { data, error } = await supabase
        .from('farmer_users')
        .insert({
            id: user.id,
            name: user.name,
            phone: user.phone,
            password_hash: user.passwordHash,
            language: user.language,
            location: user.location,
            soil_type: user.soilType,
            created_at: user.createdAt
        })
        .select()
        .single();

    if (error) {
        if (error.code === '23505') {
            throw createError('An account with this mobile number already exists.', 409);
        }

        console.error('Supabase signup error:', error.message);
        throw createError('Could not create your account. Please try again.', 500);
    }

    const token = signToken({ sub: data.id, phone: data.phone });

    return { user: toPublicUser(data), token };
}

function authenticateUser(input, dataDir) {
    const cleanPhone = normalizePhone(input.phone);
    const cleanPassword = String(input.password || '');

    if (cleanPhone.length !== 10 || !cleanPassword) {
        throw createError('Valid 10-digit mobile number and password are required.', 400);
    }

    if (dataDir !== undefined) {
        const users = readJsonFile(getUsersFile(dataDir), []);
        const user = users.find(item => item.phone === cleanPhone);

        if (!user || !verifyPassword(cleanPassword, user.passwordHash)) {
            throw createError('Invalid mobile number or password.', 401);
        }

        const token = signToken({ sub: user.id, phone: user.phone });

        return { user: toPublicUser(user), token };
    }

    return authenticateUserInSupabase(cleanPhone, cleanPassword);
}

async function authenticateUserInSupabase(phone, password) {
    const supabase = getSupabase();

    const { data: user, error } = await supabase
        .from('farmer_users')
        .select('*')
        .eq('phone', phone)
        .maybeSingle();

    if (error) {
        console.error('Supabase login error:', error.message);
        throw createError('Could not sign in. Please try again.', 500);
    }

    if (!user || !verifyPassword(password, user.password_hash)) {
        throw createError('Invalid mobile number or password.', 401);
    }

    const token = signToken({ sub: user.id, phone: user.phone });

    return { user: toPublicUser(user), token };
}

function getUserById(userId, dataDir) {
    if (dataDir !== undefined) {
        const users = readJsonFile(getUsersFile(dataDir), []);
        const user = users.find(item => item.id === userId);
        return toPublicUser(user);
    }

    return getUserByIdFromSupabase(userId);
}

async function getUserByIdFromSupabase(userId) {
    const supabase = getSupabase();

    const { data, error } = await supabase
        .from('farmer_users')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

    if (error) {
        console.error('Supabase user lookup error:', error.message);
        throw createError('Could not verify your account.', 500);
    }

    return toPublicUser(data);
}

function updateUserProfile(userId, updates, dataDir) {
    const cleanUpdates = {};

    if (typeof updates.name === 'string' && updates.name.trim().length >= 2) {
        cleanUpdates.name = updates.name.trim().slice(0, 80);
    }

    if (typeof updates.language === 'string' && LANGUAGE_NAMES[updates.language]) {
        cleanUpdates.language = updates.language;
    }

    if (typeof updates.location === 'string') {
        cleanUpdates.location = updates.location.trim().slice(0, 120);
    }

    if (typeof updates.soilType === 'string') {
        cleanUpdates.soilType = updates.soilType.trim().slice(0, 40);
    }

    if (dataDir !== undefined) {
        const usersFile = getUsersFile(dataDir);
        const users = readJsonFile(usersFile, []);
        const index = users.findIndex(user => user.id === userId);

        if (index === -1) {
            throw createError('User not found.', 404);
        }

        const target = users[index];

        Object.assign(target, cleanUpdates);
        users[index] = target;
        writeJsonFile(usersFile, users);

        return toPublicUser(target);
    }

    return updateUserProfileInSupabase(userId, cleanUpdates);
}

async function updateUserProfileInSupabase(userId, updates) {
    const supabase = getSupabase();

    const dbUpdates = {};

    if (updates.name !== undefined) dbUpdates.name = updates.name;
    if (updates.language !== undefined) dbUpdates.language = updates.language;
    if (updates.location !== undefined) dbUpdates.location = updates.location;
    if (updates.soilType !== undefined) dbUpdates.soil_type = updates.soilType;

    if (Object.keys(dbUpdates).length === 0) {
        return getUserByIdFromSupabase(userId);
    }

    const { data, error } = await supabase
        .from('farmer_users')
        .update(dbUpdates)
        .eq('id', userId)
        .select()
        .maybeSingle();

    if (error) {
        console.error('Supabase profile update error:', error.message);
        throw createError('Could not update your profile.', 500);
    }

    if (!data) {
        throw createError('User not found.', 404);
    }

    return toPublicUser(data);
}

function getUserChats(userId, dataDir) {
    if (dataDir !== undefined) {
        const allChats = readJsonFile(getChatsFile(dataDir), {});
        return Array.isArray(allChats[userId]) ? allChats[userId] : [];
    }

    return getUserChatsFromSupabase(userId);
}

async function getUserChatsFromSupabase(userId) {
    const supabase = getSupabase();

    const { data, error } = await supabase
        .from('chat_messages')
        .select('role, text, created_at')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .limit(40);

    if (error) {
        console.error('Supabase chat history error:', error.message);
        throw createError('Could not load chat history.', 500);
    }

    return (data || []).reverse().map(message => ({
        role: message.role,
        text: message.text,
        createdAt: message.created_at
    }));
}

function appendUserChat(userId, userText, botReply, dataDir) {
    const now = new Date().toISOString();

    if (dataDir !== undefined) {
        const chatsFile = getChatsFile(dataDir);
        const allChats = readJsonFile(chatsFile, {});
        const userChats = Array.isArray(allChats[userId]) ? allChats[userId] : [];

        userChats.push(
            { role: 'user', text: userText, createdAt: now },
            { role: 'model', text: botReply, createdAt: now }
        );

        allChats[userId] = userChats.slice(-40);
        writeJsonFile(chatsFile, allChats);

        return allChats[userId];
    }

    return appendUserChatToSupabase(userId, userText, botReply, now);
}

async function appendUserChatToSupabase(userId, userText, botReply, now) {
    const supabase = getSupabase();

    const { error } = await supabase
        .from('chat_messages')
        .insert([
            { user_id: userId, role: 'user', text: userText, created_at: now },
            { user_id: userId, role: 'model', text: botReply, created_at: now }
        ]);

    if (error) {
        console.error('Supabase chat insert error:', error.message);
        throw createError('Could not save chat history.', 500);
    }
}

function clearUserChats(userId, dataDir) {
    if (dataDir !== undefined) {
        const chatsFile = getChatsFile(dataDir);
        const allChats = readJsonFile(chatsFile, {});
        delete allChats[userId];
        writeJsonFile(chatsFile, allChats);
        return;
    }

    return clearUserChatsInSupabase(userId);
}

async function clearUserChatsInSupabase(userId) {
    const supabase = getSupabase();

    const { error } = await supabase
        .from('chat_messages')
        .delete()
        .eq('user_id', userId);

    if (error) {
        console.error('Supabase chat deletion error:', error.message);
        throw createError('Could not clear chat history.', 500);
    }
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
