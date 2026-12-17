const path = require('path');
const { readJsonFile } = require('../utils/storage');

const PRICES_PATH = path.join(__dirname, '..', 'data', 'prices.json');

function getMarketPrices(req, res) {
    const prices = readJsonFile(PRICES_PATH, {});
    const cropName = String(req.query.crop || '').trim();
    const crop = Object.keys(prices).find(name => name.toLowerCase() === cropName.toLowerCase());
    if (!crop) return res.json({ valid: false });
    res.json({ valid: true, crop, price: prices[crop] });
}

module.exports = { getMarketPrices };
