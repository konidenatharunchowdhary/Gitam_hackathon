/**
 * Audit Logger
 *
 * Logs every request that flows through the gateway into the audit_logs table.
 * Provides query methods for the dashboard feed, analytics, and export.
 */

const { getDb } = require('./index');
const { generateId } = require('../utils/apiKeyGen');

/**
 * Log a request to the audit trail.
 */
function logRequest({
  projectId,
  requestId,
  messagesPreview,
  decision,
  policyRule,
  inspectionSummary,
  providerUsed,
  modelUsed,
  latencyMs,
  promptTokens = 0,
  completionTokens = 0,
  costEstimate = 0,
  responseStatus = 200,
}) {
  const db = getDb();
  const id = generateId();

  const stmt = db.prepare(`
    INSERT INTO audit_logs (id, project_id, request_id, messages_preview, decision,
      policy_rule, inspection_summary, provider_used, model_used, latency_ms,
      prompt_tokens, completion_tokens, cost_estimate, response_status)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  stmt.run(
    id, projectId, requestId,
    typeof messagesPreview === 'string' ? messagesPreview : JSON.stringify(messagesPreview),
    decision,
    policyRule || null,
    typeof inspectionSummary === 'string' ? inspectionSummary : JSON.stringify(inspectionSummary),
    providerUsed, modelUsed, latencyMs,
    promptTokens, completionTokens, costEstimate, responseStatus
  );

  return id;
}

/**
 * Get recent audit logs for the live feed.
 */
function getRecentLogs(projectId, limit = 50, offset = 0) {
  const db = getDb();

  if (projectId) {
    return db.prepare(`
      SELECT * FROM audit_logs
      WHERE project_id = ?
      ORDER BY timestamp DESC
      LIMIT ? OFFSET ?
    `).all(projectId, limit, offset);
  }

  return db.prepare(`
    SELECT al.*, p.name as project_name FROM audit_logs al
    LEFT JOIN projects p ON al.project_id = p.id
    ORDER BY al.timestamp DESC
    LIMIT ? OFFSET ?
  `).all(limit, offset);
}

/**
 * Get logs for a specific org (all their projects).
 */
function getLogsByOrg(orgId, limit = 50, offset = 0, filters = {}) {
  const db = getDb();
  let query = `
    SELECT al.*, p.name as project_name FROM audit_logs al
    JOIN projects p ON al.project_id = p.id
    WHERE p.org_id = ?
  `;
  const params = [orgId];

  if (filters.decision) {
    query += ' AND al.decision = ?';
    params.push(filters.decision);
  }
  if (filters.projectId) {
    query += ' AND al.project_id = ?';
    params.push(filters.projectId);
  }

  query += ' ORDER BY al.timestamp DESC LIMIT ? OFFSET ?';
  params.push(limit, offset);

  return db.prepare(query).all(...params);
}

/**
 * Get analytics stats for an org.
 */
function getStats(orgId, hoursBack = 24) {
  const db = getDb();
  const since = new Date(Date.now() - hoursBack * 60 * 60 * 1000).toISOString();

  const total = db.prepare(`
    SELECT COUNT(*) as count FROM audit_logs al
    JOIN projects p ON al.project_id = p.id
    WHERE p.org_id = ? AND al.timestamp >= ?
  `).get(orgId, since);

  const byDecision = db.prepare(`
    SELECT decision, COUNT(*) as count FROM audit_logs al
    JOIN projects p ON al.project_id = p.id
    WHERE p.org_id = ? AND al.timestamp >= ?
    GROUP BY decision
  `).all(orgId, since);

  const byHour = db.prepare(`
    SELECT strftime('%Y-%m-%dT%H:00:00', al.timestamp) as hour,
           COUNT(*) as count,
           SUM(CASE WHEN decision = 'block' THEN 1 ELSE 0 END) as blocked
    FROM audit_logs al
    JOIN projects p ON al.project_id = p.id
    WHERE p.org_id = ? AND al.timestamp >= ?
    GROUP BY hour ORDER BY hour
  `).all(orgId, since);

  const topViolations = db.prepare(`
    SELECT policy_rule, COUNT(*) as count FROM audit_logs al
    JOIN projects p ON al.project_id = p.id
    WHERE p.org_id = ? AND al.timestamp >= ? AND al.decision != 'allow'
    AND al.policy_rule IS NOT NULL
    GROUP BY policy_rule ORDER BY count DESC LIMIT 10
  `).all(orgId, since);

  const costTotal = db.prepare(`
    SELECT COALESCE(SUM(cost_estimate), 0) as total_cost,
           COALESCE(SUM(prompt_tokens), 0) as total_prompt_tokens,
           COALESCE(SUM(completion_tokens), 0) as total_completion_tokens,
           COALESCE(AVG(latency_ms), 0) as avg_latency
    FROM audit_logs al
    JOIN projects p ON al.project_id = p.id
    WHERE p.org_id = ? AND al.timestamp >= ?
  `).get(orgId, since);

  return {
    totalRequests: total.count,
    byDecision: Object.fromEntries(byDecision.map((r) => [r.decision, r.count])),
    byHour,
    topViolations,
    ...costTotal,
  };
}

/**
 * Export logs as array (for CSV/JSON generation).
 */
function exportLogs(orgId, filters = {}) {
  const db = getDb();
  let query = `
    SELECT al.*, p.name as project_name FROM audit_logs al
    JOIN projects p ON al.project_id = p.id
    WHERE p.org_id = ?
  `;
  const params = [orgId];

  if (filters.decision) {
    query += ' AND al.decision = ?';
    params.push(filters.decision);
  }
  if (filters.since) {
    query += ' AND al.timestamp >= ?';
    params.push(filters.since);
  }

  query += ' ORDER BY al.timestamp DESC LIMIT 10000';
  return db.prepare(query).all(...params);
}

module.exports = { logRequest, getRecentLogs, getLogsByOrg, getStats, exportLogs };
