const express = require('express');
const { optionalAuth } = require('../middleware/auth.middleware');
const { postChat } = require('../controllers/chat.controller');

const router = express.Router();
router.post('/', optionalAuth, postChat);

module.exports = router;
