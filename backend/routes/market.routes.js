const express = require('express');
const { getMarketPrices } = require('../controllers/market.controller');

const router = express.Router();
router.get('/', getMarketPrices);

module.exports = router;
