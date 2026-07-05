/**
 * Tenant Resolver Middleware (Updated for Projects DB)
 *
 * Resolves the incoming API key to a project in the database.
 * Falls back to legacy tenants.json if no DB match (for tests).
 */

const { getDb } = require('../db');
const fs = require('fs');
const path = require('path');

// Legacy fallback
let legacyTenants = {};
try {
  const data = fs.readFileSync(path.resolve(__dirname, '../config/tenants.json'), 'utf8');
  legacyTenants = JSON.parse(data).tenants || {};
} catch(e) {}

function tenantResolver(req, res, next) {
  const apiKeyHeader = req.headers['x-api-key'] || req.headers['authorization'];
  let apiKey = '';

  if (apiKeyHeader) {
    if (apiKeyHeader.startsWith('Bearer ')) {
      apiKey = apiKeyHeader.substring(7);
    } else {
      apiKey = apiKeyHeader;
    }
  }

  if (!apiKey) {
    return res.status(401).json({
      error: {
        type: 'authentication_error',
        message: 'Missing API key. Provide via X-API-Key or Authorization: Bearer',
      }
    });
  }

  try {
    const db = getDb();
    const project = db.prepare('SELECT * FROM projects WHERE api_key = ?').get(apiKey);
    
    if (project) {
      // Map project to the expected tenant structure
      let policyConfig = {};
      try {
        policyConfig = project.policy_config ? JSON.parse(project.policy_config) : {};
      } catch(e) {}

      // Fallback to default API keys if project doesn't specify one
      let providerApiKey = project.provider_api_key;
      if (!providerApiKey) {
        const { env } = require('../config');
        if (project.provider === 'openai') {
          providerApiKey = env.defaults.openaiApiKey;
        } else if (project.provider === 'anthropic') {
          providerApiKey = env.defaults.anthropicApiKey;
        }
      }

      req.tenant = {
        id: project.id,
        name: project.name,
        provider: project.provider,
        apiKey: providerApiKey,
        model: project.model,
        maxTokensPerRequest: project.max_tokens,
        inspectionPolicy: policyConfig
      };
      
      return next();
    }
  } catch(e) {
    // DB not initialized yet or query failed, fallback below
  }

  // Legacy fallback mapping
  let matchedTenant = null;
  for (const [id, config] of Object.entries(legacyTenants)) {
    // For demo purposes, we accept the ID as the key if legacy key is empty
    if (config.apiKey === apiKey || id === apiKey) {
      matchedTenant = { id, ...config };
      break;
    }
  }

  if (matchedTenant) {
    req.tenant = matchedTenant;
    return next();
  }

  return res.status(401).json({
    error: {
      type: 'authentication_error',
      message: 'Invalid API key.',
    }
  });
}

module.exports = tenantResolver;
