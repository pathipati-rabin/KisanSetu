const {
    registerUser,
    authenticateUser,
    updateUserProfile,
    getUserChats,
    clearUserChats
} = require('../services/auth.service');

function signup(req, res) {
    try {
        const result = registerUser(req.body || {});
        res.status(201).json(result);
    } catch (error) {
        res.status(error.statusCode || 400).json({ error: error.message });
    }
}

function login(req, res) {
    try {
        const result = authenticateUser(req.body || {});
        res.json(result);
    } catch (error) {
        res.status(error.statusCode || 401).json({ error: error.message });
    }
}

function me(req, res) {
    res.json({ user: req.user });
}

function updateProfile(req, res) {
    try {
        const user = updateUserProfile(req.user.id, req.body || {});
        res.json({ user });
    } catch (error) {
        res.status(error.statusCode || 400).json({ error: error.message });
    }
}

function getChats(req, res) {
    const messages = getUserChats(req.user.id);
    res.json({ messages });
}

function deleteChats(req, res) {
    clearUserChats(req.user.id);
    res.json({ cleared: true });
}

module.exports = { signup, login, me, updateProfile, getChats, deleteChats };
