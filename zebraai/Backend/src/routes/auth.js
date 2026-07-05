/**
 * Auth Routes
 *
 * /api/auth/register, /api/auth/login, /api/auth/me
 */

const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getDb } = require('../db');
const { generateId } = require('../utils/apiKeyGen');
const dashAuth = require('../middleware/dashAuth');

const JWT_SECRET = process.env.JWT_SECRET || 'fallback_secret_for_hackathon';
const JWT_EXPIRES_IN = '24h';

router.post('/register', (req, res) => {
  const { email, password, orgName } = req.body;
  if (!email || !password || !orgName) {
    return res.status(400).json({ error: 'Email, password, and orgName are required' });
  }

  const db = getDb();
  
  // Check if user exists
  const existingUser = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
  if (existingUser) {
    return res.status(400).json({ error: 'Email already registered' });
  }

  try {
    db.prepare('BEGIN').run();

    // Create org
    const orgId = generateId();
    db.prepare('INSERT INTO orgs (id, name) VALUES (?, ?)').run(orgId, orgName);

    // Create user
    const userId = generateId();
    const hash = bcrypt.hashSync(password, 10);
    db.prepare('INSERT INTO users (id, email, password_hash, org_id) VALUES (?, ?, ?, ?)').run(userId, email, hash, orgId);

    db.prepare('COMMIT').run();

    // Generate token
    const token = jwt.sign({ userId, email, orgId, role: 'admin' }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

    res.status(201).json({ token, user: { id: userId, email, orgId, orgName } });
  } catch (err) {
    db.prepare('ROLLBACK').run();
    console.error(err);
    res.status(500).json({ error: 'Registration failed' });
  }
});

router.post('/login', (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required' });
  }

  const db = getDb();
  const user = db.prepare(`
    SELECT u.*, o.name as orgName 
    FROM users u 
    JOIN orgs o ON u.org_id = o.id 
    WHERE u.email = ?
  `).get(email);

  if (!user || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }

  const token = jwt.sign({ userId: user.id, email: user.email, orgId: user.org_id, role: user.role }, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

  res.json({ token, user: { id: user.id, email: user.email, orgId: user.org_id, orgName: user.orgName } });
});

router.get('/me', dashAuth, (req, res) => {
  const db = getDb();
  const user = db.prepare(`
    SELECT u.id, u.email, u.org_id, u.role, o.name as orgName 
    FROM users u 
    JOIN orgs o ON u.org_id = o.id 
    WHERE u.id = ?
  `).get(req.user.userId);

  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ user });
});

module.exports = router;
