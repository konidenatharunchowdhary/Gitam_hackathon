/**
 * SQLite Database Initialization
 *
 * Creates all tables on startup. Uses better-sqlite3 for synchronous,
 * fast, single-file database access — perfect for hackathon MVP.
 */

const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = process.env.DB_PATH || path.resolve(__dirname, '../../data/gateway.db');

let db;

function getDb() {
  if (db) return db;

  // Ensure data directory exists
  const fs = require('fs');
  const dir = path.dirname(DB_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });

  db = new Database(DB_PATH);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  initSchema();
  return db;
}

function initSchema() {
  db.exec(`
    -- Organizations
    CREATE TABLE IF NOT EXISTS orgs (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now'))
    );

    -- Users
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      org_id TEXT NOT NULL REFERENCES orgs(id),
      role TEXT DEFAULT 'admin',
      created_at TEXT DEFAULT (datetime('now'))
    );

    -- Projects
    CREATE TABLE IF NOT EXISTS projects (
      id TEXT PRIMARY KEY,
      org_id TEXT NOT NULL REFERENCES orgs(id),
      name TEXT NOT NULL,
      api_key TEXT UNIQUE NOT NULL,
      provider TEXT NOT NULL DEFAULT 'openai',
      model TEXT NOT NULL DEFAULT 'gpt-4o-mini',
      provider_api_key TEXT DEFAULT '',
      max_tokens INTEGER DEFAULT 4096,
      policy_config TEXT DEFAULT '{}',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    -- Audit Logs
    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      project_id TEXT NOT NULL REFERENCES projects(id),
      request_id TEXT NOT NULL,
      timestamp TEXT DEFAULT (datetime('now')),
      messages_preview TEXT,
      decision TEXT NOT NULL,
      policy_rule TEXT,
      inspection_summary TEXT,
      provider_used TEXT,
      model_used TEXT,
      latency_ms INTEGER DEFAULT 0,
      prompt_tokens INTEGER DEFAULT 0,
      completion_tokens INTEGER DEFAULT 0,
      cost_estimate REAL DEFAULT 0.0,
      response_status INTEGER DEFAULT 200
    );

    -- Escalations
    CREATE TABLE IF NOT EXISTS escalations (
      id TEXT PRIMARY KEY,
      audit_log_id TEXT NOT NULL REFERENCES audit_logs(id),
      project_id TEXT NOT NULL REFERENCES projects(id),
      request_body TEXT NOT NULL,
      reason TEXT,
      status TEXT DEFAULT 'pending',
      decided_by TEXT,
      decided_at TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    -- Indexes for performance
    CREATE INDEX IF NOT EXISTS idx_audit_project ON audit_logs(project_id);
    CREATE INDEX IF NOT EXISTS idx_audit_timestamp ON audit_logs(timestamp);
    CREATE INDEX IF NOT EXISTS idx_audit_decision ON audit_logs(decision);
    CREATE INDEX IF NOT EXISTS idx_escalation_status ON escalations(status);
    CREATE INDEX IF NOT EXISTS idx_escalation_project ON escalations(project_id);
    CREATE INDEX IF NOT EXISTS idx_projects_api_key ON projects(api_key);
    CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
  `);
}

function closeDb() {
  if (db) {
    db.close();
    db = null;
  }
}

module.exports = { getDb, closeDb };
