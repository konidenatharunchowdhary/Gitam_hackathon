/**
 * Request Logger Middleware
 *
 * Assigns a unique X-Request-ID to each request and logs
 * request metadata for debugging and audit purposes.
 */

const { v4: uuidv4 } = require('uuid');

function requestLogger(req, res, next) {
  // Assign unique request ID
  const requestId = req.headers['x-request-id'] || uuidv4();
  req.requestId = requestId;

  // Set the request ID on the response headers early
  res.setHeader('X-Request-ID', requestId);

  // Log the incoming request
  const timestamp = new Date().toISOString();
  const tenantId = req.headers['x-tenant-id'] || 'unknown';
  const method = req.method;
  const path = req.originalUrl || req.url;

  console.log(
    `[${timestamp}] ${method} ${path} | tenant=${tenantId} | request_id=${requestId}`
  );

  // Track timing
  const startTime = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - startTime;
    console.log(
      `[${timestamp}] ${method} ${path} | status=${res.statusCode} | ${duration}ms | request_id=${requestId}`
    );
  });

  next();
}

module.exports = requestLogger;
