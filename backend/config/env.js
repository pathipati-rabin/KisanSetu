require('dotenv').config();
const path = require('path');

const LANGUAGE_NAMES = {
    en: 'English',
    hi: 'Hindi',
    gu: 'Gujarati',
    ta: 'Tamil',
    te: 'Telugu',
    bn: 'Bengali'
};

module.exports = {
    PORT: process.env.PORT || 3000,
    OPENWEATHER_API_KEY: process.env.OPENWEATHER_API_KEY || '',
    GEMINI_API_KEY: process.env.GEMINI_API_KEY || '',
    GEMINI_MODEL: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
    AUTH_SECRET: process.env.AUTH_SECRET || '',
    LANGUAGE_NAMES,
    DATA_DIR: path.join(__dirname, '..', 'data'),
    FRONTEND_DIR: path.join(__dirname, '..', '..', 'frontend')
};
