
const { verifyToken } = require('../utils/crypto');
const { getUserById } = require('../services/auth.service');

function extractBearerToken(req) {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) return null;
    return authHeader.slice(7).trim();
}

async function optionalAuth(req, res, next) {
    try {
        const token = extractBearerToken(req);

        if (!token) {
            req.user = null;
            return next();
        }

        const payload = verifyToken(token);

        if (!payload?.sub) {
            req.user = null;
            return next();
        }

        req.user = await getUserById(payload.sub);
        return next();
    } catch (error) {
        return next(error);
    }
}

function requireAuth(req, res, next) {
    optionalAuth(req, res, () => {
        if (!req.user) {
            return res.status(401).json({
                error: 'Authentication required. Please sign in.'
            });
        }

        return next();
    });
}

module.exports = { optionalAuth, requireAuth };
