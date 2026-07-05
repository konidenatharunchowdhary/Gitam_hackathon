/**
 * LLM Proxy Gateway — Main Entry Point
 *
 * Modified to support Dashboard API, SQLite Auth, and Socket.io
 */

const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const { env } = require('./config');
const { getDb } = require('./db');
const authMiddleware = require('./middleware/auth');
const tenantResolver = require('./middleware/tenantResolver');
const requestLogger = require('./middleware/requestLogger');
const dashAuth = require('./middleware/dashAuth');

const chatRoute = require('./routes/chat');
const authRoute = require('./routes/auth');
const projectsRoute = require('./routes/projects');
const dashboardRoute = require('./routes/dashboard');

const { GatewayError } = require('./utils/errors');
const seed = require('./db/seed');

// ── Create Express App & Server ─────────────────────────────────────
const app = express();
const server = http.createServer(app);

// ── Socket.io Setup ─────────────────────────────────────────────────
const io = new Server(server, {
  cors: { origin: '*', methods: ['GET', 'POST'] }
});

app.set('io', io); // Attach to app for access in routes

io.on('connection', (socket) => {
  console.log('[Socket] Client connected:', socket.id);
  socket.on('disconnect', () => {
    console.log('[Socket] Client disconnected:', socket.id);
  });
});

// ── Global Middleware ───────────────────────────────────────────────
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '10mb' }));
app.use(morgan('dev'));
app.use(requestLogger);

// ── Initialize DB & Seed ────────────────────────────────────────────
getDb(); // Creates schema if it doesn't exist
seed(); // Seeds demo data if DB is empty

// ── Health Check ────────────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({ status: 'healthy', service: 'llm-proxy-gateway', version: '2.0.0' });
});

// ── Dashboard APIs ──────────────────────────────────────────────────
app.use('/api/auth', authRoute);
app.use('/api/projects', dashAuth, projectsRoute);
app.use('/api/dashboard', dashAuth, dashboardRoute);

// ── Chat Proxy Endpoint ─────────────────────────────────────────────
app.use(
  '/v1/chat/completions',
  tenantResolver, // Resolves project via API key
  chatRoute
);

// ── 404 Handler ─────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

// ── Global Error Handler ────────────────────────────────────────────
app.use((err, req, res, _next) => {
  if (err instanceof GatewayError) {
    return res.status(err.statusCode).json(err.toJSON());
  }
  console.error('[ERROR]', err);
  res.status(500).json({
    error: { type: 'internal_error', message: 'An internal error occurred.' },
  });
});

// ── Start Server ────────────────────────────────────────────────────
const PORT = env.port || 3000;

server.listen(PORT, () => {
  console.log('');
  console.log('╔══════════════════════════════════════════════════════╗');
  console.log('║           LLM PROXY GATEWAY  v2.0.0                ║');
  console.log('╠══════════════════════════════════════════════════════╣');
  console.log(`║  Server:     http://localhost:${PORT}                  ║`);
  console.log(`║  WebSocket:  Attached                                ║`);
  console.log('╚══════════════════════════════════════════════════════╝');
  console.log('');
});

module.exports = { app, server };
