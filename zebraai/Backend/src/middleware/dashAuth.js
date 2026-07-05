/**
 * Dashboard Auth Middleware
 *
 * Verifies JWT tokens for dashboard API access.
 */

const jwt = require('jsonwebtoken');

function dashAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Missing or invalid authorization header' });
  }

  const token = authHeader.split(' ')[1];
  const secret = process.env.JWT_SECRET || 'fallback_secret_for_hackathon';

  try {
    const decoded = jwt.verify(token, secret);
    req.user = decoded; // { userId, email, orgId, role }
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

module.exports = dashAuth;
