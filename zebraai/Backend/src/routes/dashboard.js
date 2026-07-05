/**
 * Dashboard API
 *
 * Provides endpoints for the dashboard frontend:
 * /api/dashboard/feed, /api/dashboard/stats, /api/dashboard/escalations, /api/dashboard/export
 */

const express = require('express');
const router = express.Router();
const auditLogger = require('../db/auditLogger');
const escalationStore = require('../db/escalationStore');

// All routes require authentication (orgId available via req.user)

router.get('/feed', (req, res) => {
  const limit = parseInt(req.query.limit) || 50;
  const offset = parseInt(req.query.offset) || 0;
  const filters = {
    projectId: req.query.projectId,
    decision: req.query.decision
  };

  const logs = auditLogger.getLogsByOrg(req.user.orgId, limit, offset, filters);
  
  // Parse JSON strings back to objects for the frontend
  const parsedLogs = logs.map(log => {
    try {
      return {
        ...log,
        messages_preview: log.messages_preview ? JSON.parse(log.messages_preview) : null,
        inspection_summary: log.inspection_summary ? JSON.parse(log.inspection_summary) : null
      };
    } catch(e) {
      return log;
    }
  });

  res.json({ logs: parsedLogs });
});

router.get('/stats', (req, res) => {
  const hours = parseInt(req.query.hours) || 24;
  const stats = auditLogger.getStats(req.user.orgId, hours);
  res.json({ stats });
});

router.get('/escalations', (req, res) => {
  const status = req.query.status || 'pending';
  const escalations = escalationStore.listAll(req.user.orgId, status);
  
  const parsed = escalations.map(esc => {
    try {
      return {
        ...esc,
        request_body: esc.request_body ? JSON.parse(esc.request_body) : null
      };
    } catch(e) {
      return esc;
    }
  });

  res.json({ escalations: parsed });
});

router.post('/escalations/:id/resolve', (req, res) => {
  const { decision } = req.body; // 'approved' or 'denied'
  if (!['approved', 'denied'].includes(decision)) {
    return res.status(400).json({ error: 'Decision must be approved or denied' });
  }

  // Validate it belongs to user's org
  const escalation = escalationStore.getById(req.params.id);
  if (!escalation) return res.status(404).json({ error: 'Escalation not found' });
  
  const { getDb } = require('../db');
  const db = getDb();
  const project = db.prepare('SELECT org_id FROM projects WHERE id = ?').get(escalation.project_id);
  
  if (!project || project.org_id !== req.user.orgId) {
    return res.status(403).json({ error: 'Unauthorized' });
  }

  const success = escalationStore.resolve(req.params.id, decision, req.user.email);
  if (success) {
    res.json({ message: 'Escalation resolved successfully' });
  } else {
    res.status(400).json({ error: 'Failed to resolve escalation' });
  }
});

router.get('/export', (req, res) => {
  const format = req.query.format || 'csv';
  const filters = {
    decision: req.query.decision,
    since: req.query.since
  };

  const logs = auditLogger.exportLogs(req.user.orgId, filters);

  if (format === 'json') {
    res.header('Content-Type', 'application/json');
    res.attachment(`audit-export-${new Date().toISOString()}.json`);
    return res.json(logs);
  }

  // Simple CSV generation
  const headers = ['ID', 'Project', 'Request ID', 'Timestamp', 'Decision', 'Policy Rule', 'Provider', 'Model', 'Latency (ms)', 'Prompt Tokens', 'Completion Tokens', 'Cost Estimate', 'Response Status'];
  
  const csvRows = logs.map(log => [
    log.id,
    log.project_name || log.project_id,
    log.request_id,
    log.timestamp,
    log.decision,
    log.policy_rule || '',
    log.provider_used,
    log.model_used,
    log.latency_ms,
    log.prompt_tokens,
    log.completion_tokens,
    log.cost_estimate,
    log.response_status
  ].map(val => `"${String(val).replace(/"/g, '""')}"`).join(','));

  const csvString = [headers.join(','), ...csvRows].join('\n');

  res.header('Content-Type', 'text/csv');
  res.attachment(`audit-export-${new Date().toISOString()}.csv`);
  res.send(csvString);
});

module.exports = router;
