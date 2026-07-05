/**
 * Authentication Middleware
 *
 * Validates the Authorization header against the gateway API key.
 * Expects: Authorization: Bearer <gateway-api-key>
 */

const { env } = require('../config');
const { AuthenticationError } = require('../utils/errors');

function authMiddleware(req, res, next) {
  // Skip auth if no gateway key is configured (open access)
  if (!env.gatewayApiKey) {
    return next();
  }

  const authHeader = req.headers.authorization;

  if (!authHeader) {
    return next(new AuthenticationError('Missing Authorization header'));
  }

  // Parse "Bearer <token>"
  const parts = authHeader.split(' ');
  if (parts.length !== 2 || parts[0] !== 'Bearer') {
    return next(
      new AuthenticationError('Invalid Authorization format. Expected: Bearer <api-key>')
    );
  }

  const token = parts[1];
  if (token !== env.gatewayApiKey) {
    return next(new AuthenticationError('Invalid API key'));
  }

  next();
}

module.exports = authMiddleware;
