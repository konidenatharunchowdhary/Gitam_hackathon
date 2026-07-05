/**
 * Inspection Pipeline
 *
 * Orchestrates all inspection checks on incoming chat completion requests.
 * Runs enabled inspectors based on the tenant's inspection policy,
 * aggregates results, and determines overall pass/flag/block status.
 *
 * The pipeline is now async to support the optional LLM-based prompt
 * injection classifier.
 *
 * Inspector list (in execution order):
 *  1. PII & Secrets detection    (regex-based)
 *  2. Prompt Injection detection (heuristic + optional LLM classifier)
 *  3. Tool-Call validation       (allow-list + param rules)
 *  4. Token Budget enforcement   (char-based estimation)
 *  5. Content Policy             (keyword blocklist)
 */

const { determineOverallStatus } = require('./types');
const piiInspector = require('./inspectors/pii');
const promptInjectionInspector = require('./inspectors/promptInjection');
const tokenBudgetInspector = require('./inspectors/tokenBudget');
const contentPolicyInspector = require('./inspectors/contentPolicy');
const toolCallInspector = require('./inspectors/toolCall');

/**
 * Run the full inspection pipeline on a request.
 *
 * @param {Array}  messages       - The messages array from the chat completion request
 * @param {Object} tenantConfig   - The resolved tenant configuration
 * @param {Object} requestBody    - The full request body (needed for tool-call validation)
 * @returns {Promise<InspectionReport>} Aggregated inspection report
 */
async function runInspection(messages, tenantConfig, requestBody = {}) {
  const startTime = Date.now();
  const policy = tenantConfig.inspectionPolicy || {};
  const results = [];

  // ── 1. PII & Secrets Detection ────────────────────────────────────
  if (policy.enablePII !== false) {
    results.push(piiInspector.inspect(messages));
  }

  // ── 2. Prompt Injection Detection ─────────────────────────────────
  if (policy.enablePromptInjection !== false) {
    if (policy.enableLLMClassifier) {
      // Async path: heuristic + LLM classifier
      results.push(await promptInjectionInspector.inspectAsync(messages, tenantConfig));
    } else {
      // Sync path: heuristic only
      results.push(promptInjectionInspector.inspect(messages));
    }
  }

  // ── 3. Tool-Call Validation ───────────────────────────────────────
  if (policy.enableToolCallValidator) {
    results.push(
      toolCallInspector.inspect(requestBody, policy.toolCallRules)
    );
  }

  // ── 4. Token Budget Enforcement ───────────────────────────────────
  if (policy.enableTokenBudget !== false) {
    results.push(
      tokenBudgetInspector.inspect(messages, tenantConfig.maxTokensPerRequest)
    );
  }

  // ── 5. Content Policy ─────────────────────────────────────────────
  if (policy.enableContentPolicy !== false) {
    results.push(
      contentPolicyInspector.inspect(messages, policy.blockedKeywords || [])
    );
  }

  const durationMs = Date.now() - startTime;
  const status = determineOverallStatus(results);

  return {
    status,
    checks: results,
    duration_ms: durationMs,
  };
}

/**
 * Get a list of inspector names that were run.
 */
function getInspectorNames(report) {
  return report.checks.map((c) => c.inspector);
}

/**
 * Get only the findings (failed checks) from a report.
 */
function getFindings(report) {
  return report.checks
    .filter((c) => !c.passed)
    .map((c) => ({
      inspector: c.inspector,
      severity: c.severity,
      findings: c.findings,
    }));
}

module.exports = {
  runInspection,
  getInspectorNames,
  getFindings,
};
