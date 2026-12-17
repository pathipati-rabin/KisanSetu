const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const { hashPassword, verifyPassword, signToken, verifyToken } = require('../backend/utils/crypto');
const {
    registerUser,
    authenticateUser,
    getUserById,
    updateUserProfile,
    getUserChats,
    appendUserChat,
    clearUserChats
} = require('../backend/services/auth.service');

test('hashPassword and verifyPassword validate matching passwords only', () => {
    const hash = hashPassword('1234');
    assert.equal(verifyPassword('1234', hash), true);
    assert.equal(verifyPassword('9999', hash), false);
});

test('signToken and verifyToken verify valid tokens and reject tampered ones', () => {
    const token = signToken({ sub: 'user-1', phone: '9876543210' });
    const decoded = verifyToken(token);
    assert.equal(decoded.sub, 'user-1');
    assert.equal(decoded.phone, '9876543210');
    assert.equal(verifyToken(`${token}tampered`), null);
});

test('user signup, login, profile update, and chat history work with temp data dir', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'kisan-setu-auth-'));
    try {
        const { user, token } = registerUser({
            name: 'Ramesh Patil',
            phone: '9876543210',
            password: 'secret',
            language: 'hi',
            location: 'Nashik, Maharashtra',
            soilType: 'Black'
        }, tmpDir);

        assert.equal(user.name, 'Ramesh Patil');
        assert.equal(user.passwordHash, undefined);
        assert.ok(token);

        assert.throws(() => {
            registerUser({
                name: 'Duplicate',
                phone: '9876543210',
                password: 'secret'
            }, tmpDir);
        }, /already exists/);

        const loggedIn = authenticateUser({ phone: '9876543210', password: 'secret' }, tmpDir);
        assert.equal(loggedIn.user.id, user.id);

        assert.throws(() => {
            authenticateUser({ phone: '9876543210', password: 'wrong' }, tmpDir);
        }, /Invalid/);

        const updated = updateUserProfile(user.id, { language: 'en', location: 'Pune, Maharashtra' }, tmpDir);
        assert.equal(updated.language, 'en');
        assert.equal(getUserById(user.id, tmpDir).location, 'Pune, Maharashtra');

        appendUserChat(user.id, 'Best crop for black soil?', 'Cotton and Soybean.', tmpDir);
        assert.equal(getUserChats(user.id, tmpDir).length, 2);

        clearUserChats(user.id, tmpDir);
        assert.equal(getUserChats(user.id, tmpDir).length, 0);
    } finally {
        fs.rmSync(tmpDir, { recursive: true, force: true });
    }
});
