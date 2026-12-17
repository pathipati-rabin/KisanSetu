const express = require('express');
const { getReverseLocation } = require('../controllers/location.controller');

const router = express.Router();
router.get('/reverse', getReverseLocation);

module.exports = router;
