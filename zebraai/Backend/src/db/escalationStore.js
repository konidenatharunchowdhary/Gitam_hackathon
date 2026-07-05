/**
 * Escalation Store
 *
 * CRUD for the escalation queue — requests held for human approval.
 */

const { getDb } = require('./index');
const { generateId } = require('../utils/apiKeyGen');

/**
 * Create a new escalation (hold a request for approval).
 */
function createEscalation({ auditLogId, projectId, requestBody, reason }) {
  const db = getDb();
  const id = generateId();

  db.prepare(`
    INSERT INTO escalations (id, audit_log_id, project_id, request_body, reason)
    VALUES (?, ?, ?, ?, ?)
  `).run(id, auditLogId, projectId, JSON.stringify(requestBody), reason || null);

  return id;
}

/**
 * List pending escalations for an org.
 */
function listPending(orgId) {
  const db = getDb();
  return db.prepare(`
    SELECT e.*, p.name as project_name,
           al.messages_preview, al.inspection_summary, al.timestamp as request_time
    FROM escalations e
    JOIN projects p ON e.project_id = p.id
    JOIN audit_logs al ON e.audit_log_id = al.id
    WHERE p.org_id = ? AND e.status = 'pending'
    ORDER BY e.created_at DESC
  `).all(orgId);
}

/**
 * List all escalations for an org (with optional status filter).
 */
function listAll(orgId, status = null) {
  const db = getDb();
  if (status) {
    return db.prepare(`
      SELECT e.*, p.name as project_name FROM escalations e
      JOIN projects p ON e.project_id = p.id
      WHERE p.org_id = ? AND e.status = ?
      ORDER BY e.created_at DESC
    `).all(orgId, status);
  }
  return db.prepare(`
    SELECT e.*, p.name as project_name FROM escalations e
    JOIN projects p ON e.project_id = p.id
    WHERE p.org_id = ?
    ORDER BY e.created_at DESC
  `).all(orgId);
}

/**
 * Resolve an escalation (approve or deny).
 */
function resolve(escalationId, decision, userId) {
  const db = getDb();
  const result = db.prepare(`
    UPDATE escalations
    SET status = ?, decided_by = ?, decided_at = datetime('now')
    WHERE id = ? AND status = 'pending'
  `).run(decision, userId, escalationId);

  return result.changes > 0;
}

/**
 * Get a single escalation by ID.
 */
function getById(escalationId) {
  const db = getDb();
  return db.prepare(`
    SELECT e.*, p.name as project_name,
           al.messages_preview, al.inspection_summary
    FROM escalations e
    JOIN projects p ON e.project_id = p.id
    JOIN audit_logs al ON e.audit_log_id = al.id
    WHERE e.id = ?
  `).get(escalationId);
}

module.exports = { createEscalation, listPending, listAll, resolve, getById };
