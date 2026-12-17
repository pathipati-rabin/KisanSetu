
const {
    registerUser,
    authenticateUser,
    updateUserProfile,
    getUserChats,
    clearUserChats
} = require('../services/auth.service');

async function signup(req, res) {
    try {
        const result = await registerUser(req.body || {});
        res.status(201).json(result);
    } catch (error) {
        res.status(error.statusCode || 400).json({ error: error.message });
    }
}

async function login(req, res) {
    try {
        const result = await authenticateUser(req.body || {});
        res.json(result);
    } catch (error) {
        res.status(error.statusCode || 401).json({ error: error.message });
    }
}

function me(req, res) {
    res.json({ user: req.user });
}

async function updateProfile(req, res) {
    try {
        const user = await updateUserProfile(req.user.id, req.body || {});
        res.json({ user });
    } catch (error) {
        res.status(error.statusCode || 400).json({ error: error.message });
    }
}

async function getChats(req, res) {
    try {
        const messages = await getUserChats(req.user.id);
        res.json({ messages });
    } catch (error) {
        res.status(error.statusCode || 500).json({ error: error.message });
    }
}

async function deleteChats(req, res) {
    try {
        await clearUserChats(req.user.id);
        res.json({ cleared: true });
    } catch (error) {
        res.status(error.statusCode || 500).json({ error: error.message });
    }
}

module.exports = { signup, login, me, updateProfile, getChats, deleteChats };
