const path = require('path');
const fs = require('fs');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

// ── Environment Config ──────────────────────────────────────────────
const env = {
  port: parseInt(process.env.PORT, 10) || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  gatewayApiKey: process.env.GATEWAY_API_KEY || '',
  defaults: {
    openaiApiKey: process.env.OPENAI_API_KEY || '',
    anthropicApiKey: process.env.ANTHROPIC_API_KEY || '',
  },
};

// ── Tenant Config ───────────────────────────────────────────────────
const tenantsPath = path.resolve(__dirname, 'tenants.json');
let tenantsData = { tenants: {} };

try {
  const raw = fs.readFileSync(tenantsPath, 'utf-8');
  tenantsData = JSON.parse(raw);
} catch (err) {
  console.warn(`[config] Could not load tenants.json: ${err.message}`);
  console.warn('[config] Running with empty tenant configuration');
}

/**
 * Get a tenant's configuration by ID.
 * Falls back to default provider API keys if the tenant doesn't specify one.
 */
function getTenant(tenantId) {
  const tenant = tenantsData.tenants[tenantId];
  if (!tenant) return null;

  // Inject default API keys if tenant doesn't provide its own
  const resolved = { ...tenant, id: tenantId };
  if (!resolved.apiKey) {
    if (resolved.provider === 'openai') {
      resolved.apiKey = env.defaults.openaiApiKey;
    } else if (resolved.provider === 'anthropic') {
      resolved.apiKey = env.defaults.anthropicApiKey;
    }
  }
  return resolved;
}

/**
 * List all tenant IDs.
 */
function listTenants() {
  return Object.keys(tenantsData.tenants);
}

module.exports = Object.freeze({
  env,
  getTenant,
  listTenants,
});
