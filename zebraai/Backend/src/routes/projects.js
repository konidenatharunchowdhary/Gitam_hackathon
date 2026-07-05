/**
 * Projects API
 *
 * CRUD operations for projects + policy configuration.
 */

const express = require('express');
const router = express.Router();
const { getDb } = require('../db');
const { generateId, generateApiKey } = require('../utils/apiKeyGen');

// All routes require authentication (orgId available via req.user)
// router is mounted under /api/projects

router.get('/', (req, res) => {
  const db = getDb();
  const projects = db.prepare('SELECT id, name, api_key, provider, model, max_tokens, created_at, updated_at FROM projects WHERE org_id = ? ORDER BY created_at DESC').all(req.user.orgId);
  res.json({ projects });
});

router.post('/', (req, res) => {
  const { name, provider = 'openai', model = 'gpt-4o-mini', provider_api_key = '' } = req.body;
  if (!name) return res.status(400).json({ error: 'Project name is required' });

  const db = getDb();
  const id = generateId();
  const apiKey = generateApiKey();
  
  // Default minimal policy
  const defaultPolicy = {
    enablePII: true,
    enablePromptInjection: true,
    enableTokenBudget: true,
    enableContentPolicy: false,
    enableToolCallValidator: false,
    blockedKeywords: [],
    toolCallRules: { allowedTools: {}, defaultAction: 'block' }
  };

  db.prepare(`
    INSERT INTO projects (id, org_id, name, api_key, provider, model, provider_api_key, policy_config)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `).run(id, req.user.orgId, name, apiKey, provider, model, provider_api_key, JSON.stringify(defaultPolicy));

  const newProject = db.prepare('SELECT id, name, api_key, provider, model, max_tokens, policy_config, created_at FROM projects WHERE id = ?').get(id);
  if(newProject && newProject.policy_config) newProject.policy_config = JSON.parse(newProject.policy_config);
  
  res.status(201).json({ project: newProject });
});

router.get('/:id', (req, res) => {
  const db = getDb();
  const project = db.prepare('SELECT * FROM projects WHERE id = ? AND org_id = ?').get(req.params.id, req.user.orgId);
  if (!project) return res.status(404).json({ error: 'Project not found' });
  
  if(project.policy_config) project.policy_config = JSON.parse(project.policy_config);
  res.json({ project });
});

router.put('/:id', (req, res) => {
  const { name, provider, model, provider_api_key, max_tokens } = req.body;
  const db = getDb();
  
  const existing = db.prepare('SELECT id FROM projects WHERE id = ? AND org_id = ?').get(req.params.id, req.user.orgId);
  if (!existing) return res.status(404).json({ error: 'Project not found' });

  const updates = [];
  const params = [];
  
  if (name !== undefined) { updates.push('name = ?'); params.push(name); }
  if (provider !== undefined) { updates.push('provider = ?'); params.push(provider); }
  if (model !== undefined) { updates.push('model = ?'); params.push(model); }
  if (provider_api_key !== undefined) { updates.push('provider_api_key = ?'); params.push(provider_api_key); }
  if (max_tokens !== undefined) { updates.push('max_tokens = ?'); params.push(max_tokens); }

  if (updates.length > 0) {
    updates.push('updated_at = datetime("now")');
    params.push(req.params.id, req.user.orgId);
    db.prepare(`UPDATE projects SET ${updates.join(', ')} WHERE id = ? AND org_id = ?`).run(...params);
  }

  const project = db.prepare('SELECT id, name, provider, model, max_tokens, updated_at FROM projects WHERE id = ?').get(req.params.id);
  res.json({ project });
});

router.put('/:id/policy', (req, res) => {
  const policy_config = req.body;
  const db = getDb();
  
  const existing = db.prepare('SELECT id FROM projects WHERE id = ? AND org_id = ?').get(req.params.id, req.user.orgId);
  if (!existing) return res.status(404).json({ error: 'Project not found' });

  db.prepare('UPDATE projects SET policy_config = ?, updated_at = datetime("now") WHERE id = ?').run(JSON.stringify(policy_config), req.params.id);
  
  res.json({ message: 'Policy updated successfully' });
});

router.post('/:id/regenerate-key', (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT id FROM projects WHERE id = ? AND org_id = ?').get(req.params.id, req.user.orgId);
  if (!existing) return res.status(404).json({ error: 'Project not found' });

  const newKey = generateApiKey();
  db.prepare('UPDATE projects SET api_key = ?, updated_at = datetime("now") WHERE id = ?').run(newKey, req.params.id);
  
  res.json({ api_key: newKey });
});

router.delete('/:id', (req, res) => {
  const db = getDb();
  const existing = db.prepare('SELECT id FROM projects WHERE id = ? AND org_id = ?').get(req.params.id, req.user.orgId);
  if (!existing) return res.status(404).json({ error: 'Project not found' });

  // Delete associated audit logs and escalations first
  db.prepare('BEGIN').run();
  try {
    db.prepare('DELETE FROM escalations WHERE project_id = ?').run(req.params.id);
    db.prepare('DELETE FROM audit_logs WHERE project_id = ?').run(req.params.id);
    db.prepare('DELETE FROM projects WHERE id = ?').run(req.params.id);
    db.prepare('COMMIT').run();
    res.json({ message: 'Project deleted' });
  } catch(e) {
    db.prepare('ROLLBACK').run();
    res.status(500).json({ error: 'Failed to delete project' });
  }
});

module.exports = router;
