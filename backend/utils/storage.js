const fs = require('fs');
const path = require('path');
const { DATA_DIR } = require('../config/env');

function ensureDataDir(dataDir = DATA_DIR) {
    if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
    }
}

function readJsonFile(filePath, fallback) {
    try {
        if (!fs.existsSync(filePath)) return fallback;
        const raw = fs.readFileSync(filePath, 'utf8').trim();
        return raw ? JSON.parse(raw) : fallback;
    } catch (error) {
        console.error(`Failed to read JSON file ${filePath}:`, error);
        return fallback;
    }
}

function writeJsonFile(filePath, data) {
    ensureDataDir(path.dirname(filePath));
    const tmpPath = `${filePath}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tmpPath, filePath);
}

module.exports = { ensureDataDir, readJsonFile, writeJsonFile };
