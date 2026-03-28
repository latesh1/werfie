const jwt = require('jsonwebtoken');
const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret';

module.exports = (req, res, next) => {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) return res.status(401).json({ error: 'No token provided' });

    try {
        console.log('[Auth Middleware] Verifying token:', token ? `${token.substring(0, 10)}...` : 'NONE');
        const decoded = jwt.verify(token, JWT_SECRET);
        console.log('[Auth Middleware] Token verified for userId:', decoded.sub || decoded.id || decoded.userId);
        req.user = {
            userId: decoded.sub || decoded.id || decoded.userId,
            email: decoded.email,
            role: decoded.role,
        };
        next();
    } catch (error) {
        console.error('[Auth Middleware] JWT Verification Error:', error.message);
        return res.status(401).json({ error: 'Invalid token', details: error.message });
    }
};
