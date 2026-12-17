const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const { AUTH_SECRET, DATA_DIR } = require('../config/env');
const { ensureDataDir } = require('./storage');

const TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;
let cachedSecret = null;

function getAuthSecret() {
    if (AUTH_SECRET) return AUTH_SECRET;
    if (cachedSecret) return cachedSecret;

    const secretPath = path.join(DATA_DIR, '.auth-secret');
    ensureDataDir(DATA_DIR);
    if (fs.existsSync(secretPath)) {
        cachedSecret = fs.readFileSync(secretPath, 'utf8').trim();
    } else {
        cachedSecret = crypto.randomBytes(32).toString('hex');
        fs.writeFileSync(secretPath, cachedSecret, 'utf8');
    }
    return cachedSecret;
}

function hashPassword(password) {
    const salt = crypto.randomBytes(16).toString('hex');
    const derived = crypto.scryptSync(password, salt, 64).toString('hex');
    return `${salt}:${derived}`;
}

function verifyPassword(password, storedHash) {
    if (!storedHash || !storedHash.includes(':')) return false;
    const [salt, keyHex] = storedHash.split(':');
    const derived = crypto.scryptSync(password, salt, 64);
    const keyBuf = Buffer.from(keyHex, 'hex');
    if (derived.length !== keyBuf.length) return false;
    return crypto.timingSafeEqual(derived, keyBuf);
}

function base64UrlEncode(input) {
    return Buffer.from(input).toString('base64url');
}

function base64UrlDecode(input) {
    return Buffer.from(input, 'base64url').toString('utf8');
}

function signToken(payload, ttlMs = TOKEN_TTL_MS) {
    const data = {
        ...payload,
        exp: Date.now() + ttlMs
    };
    const encoded = base64UrlEncode(JSON.stringify(data));
    const signature = crypto
        .createHmac('sha256', getAuthSecret())
        .update(encoded)
        .digest('base64url');
    return `${encoded}.${signature}`;
}

function verifyToken(token) {
    if (!token || typeof token !== 'string' || !token.includes('.')) return null;
    const [encoded, signature] = token.split('.');
    const expected = crypto
        .createHmac('sha256', getAuthSecret())
        .update(encoded)
        .digest('base64url');

    const sigBuf = Buffer.from(signature);
    const expBuf = Buffer.from(expected);
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
        return null;
    }

    try {
        const parsed = JSON.parse(base64UrlDecode(encoded));
        if (!parsed.exp || parsed.exp < Date.now()) return null;
        return parsed;
    } catch {
        return null;
    }
}

module.exports = { hashPassword, verifyPassword, signToken, verifyToken };
