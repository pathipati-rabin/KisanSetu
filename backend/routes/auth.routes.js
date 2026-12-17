const express = require('express');
const { requireAuth } = require('../middleware/auth.middleware');
const { signup, login, me, updateProfile, getChats, deleteChats } = require('../controllers/auth.controller');

const router = express.Router();

router.post('/signup', signup);
router.post('/login', login);
router.get('/me', requireAuth, me);
router.patch('/profile', requireAuth, updateProfile);
router.get('/chats', requireAuth, getChats);
router.delete('/chats', requireAuth, deleteChats);

module.exports = router;
