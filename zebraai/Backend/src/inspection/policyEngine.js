/**
 * Policy Rule Engine
 *
 * Evaluates a set of JSON-defined rules against inspection results
 * to determine the final action for a request.
 *
 * Each rule has:
 *   - condition: what inspector + what status triggers this rule
 *   - action:    what to do — "block", "flag", "require_approval", "allow"
 *   - message:   human-readable explanation
 *
 * Rules are evaluated in order; the first matching rule wins.
 * If no rule matches, the default action is "allow".
 *
 * ── Example policy.json ─────────────────────────────────────────────
 *
 *  {
 *    "rules": [
 *      {
 *        "id": "block-on-secrets",
 *        "condition": { "inspector": "pii", "hasSecrets": true },
 *        "action": "block",
 *        "message": "Request blocked: API keys or secrets detected in message content"
 *      },
 *      {
 *        "id": "block-on-injection",
 *        "condition": { "inspector": "promptInjection", "severity": "critical" },
 *        "action": "block",
 *        "message": "Request blocked: prompt injection detected"
 *      },
 *      {
 *        "id": "flag-on-pii",
 *        "condition": { "inspector": "pii", "failed": true },
 *        "action": "flag",
 *        "message": "PII detected in request — flagged for review"
 *      },
 *      {
 *        "id": "approve-send-money",
 *        "condition": { "inspector": "toolCall", "requiresApproval": true },
 *        "action": "require_approval",
 *        "message": "Tool call requires human approval before execution"
 *      }
 *    ],
 *    "defaultAction": "allow"
 *  }
 */

const fs = require('fs');
const path = require('path');

const POLICY_DIR = path.resolve(__dirname, '../config/policies');

/**
 * Load a tenant's policy rules from disk.
 * Returns null if no policy file exists for the tenant.
 *
 * @param {string} tenantId
 * @returns {Object|null} - parsed policy object or null
 */
function loadPolicy(tenantId) {
  const filePath = path.join(POLICY_DIR, `${tenantId}.json`);
  try {
    const raw = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

// ── Policy cache (avoid re-reading files on every request) ──────────
const policyCache = new Map();
const CACHE_TTL_MS = 30_000; // 30 seconds

function getCachedPolicy(tenantId) {
  const cached = policyCache.get(tenantId);
  if (cached && Date.now() - cached.loadedAt < CACHE_TTL_MS) {
    return cached.policy;
  }
  const policy = loadPolicy(tenantId);
  policyCache.set(tenantId, { policy, loadedAt: Date.now() });
  return policy;
}

/**
 * Check if a single rule's condition matches the inspection report.
 *
 * @param {Object}              condition - the rule's condition object
 * @param {InspectionResult[]}  checks    - array of inspector results
 * @returns {boolean}
 */
function conditionMatches(condition, checks) {
  // Find the relevant inspector result
  const inspectorResult = checks.find((c) => c.inspector === condition.inspector);

  // If the inspector wasn't run, the condition can't match
  if (!inspectorResult) return false;

  // "failed": true — the inspector must have failed
  if (condition.failed === true && inspectorResult.passed) return false;
  if (condition.failed === false && !inspectorResult.passed) return false;

  // "severity" — the inspector's severity must match exactly
  if (condition.severity && inspectorResult.severity !== condition.severity) return false;

  // "hasSecrets" — check the metadata for secret detection
  if (condition.hasSecrets === true) {
    if (!inspectorResult.metadata?.secretCount || inspectorResult.metadata.secretCount === 0) {
      return false;
    }
  }

  // "requiresApproval" — check tool-call metadata
  if (condition.requiresApproval === true) {
    if (!inspectorResult.metadata?.requiresApproval) return false;
  }

  // "minConfidence" — check LLM classifier confidence
  if (condition.minConfidence !== undefined) {
    const confidence = inspectorResult.metadata?.classifierResult?.confidence;
    if (!confidence || confidence < condition.minConfidence) return false;
  }

  // If we got here, all specified conditions matched
  return true;
}

/**
 * Evaluate the policy rules against an inspection report.
 *
 * @param {string}           tenantId - tenant identifier
 * @param {InspectionReport} report   - the full inspection report
 * @returns {Object} - { action, matchedRule, message }
 *   action: "block" | "flag" | "require_approval" | "allow"
 */
function evaluate(tenantId, report) {
  const policy = getCachedPolicy(tenantId);

  // No policy file → use the pipeline's built-in severity-based logic
  if (!policy || !Array.isArray(policy.rules)) {
    return {
      action: 'allow',
      matchedRule: null,
      message: 'No policy rules configured — using default inspection logic',
    };
  }

  for (const rule of policy.rules) {
    if (conditionMatches(rule.condition, report.checks)) {
      return {
        action: rule.action,
        matchedRule: rule.id || 'unnamed',
        message: rule.message || `Rule "${rule.id}" triggered`,
      };
    }
  }

  return {
    action: policy.defaultAction || 'allow',
    matchedRule: null,
    message: 'No policy rule matched — using default action',
  };
}

/**
 * Clear the policy cache (useful for tests or hot-reload).
 */
function clearCache() {
  policyCache.clear();
}

module.exports = { evaluate, loadPolicy, clearCache, conditionMatches };
