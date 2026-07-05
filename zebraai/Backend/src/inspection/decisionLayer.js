/**
 * Decision Layer
 *
 * The final arbiter that maps inspection + policy results into exactly
 * one of four outcomes:
 *
 *   ALLOW     — forward to provider as-is
 *   BLOCK     — reject the request
 *   REDACT    — strip PII/secrets, then forward
 *   ESCALATE  — hold for human approval
 */

const { redactMessages } = require('./redactor');

const DECISIONS = {
  ALLOW: 'allow',
  BLOCK: 'block',
  REDACT: 'redact',
  ESCALATE: 'escalate',
};

/**
 * Determine the decision for a request based on inspection report and policy result.
 *
 * @param {Object} inspectionReport - from the inspection pipeline
 * @param {Object} policyResult     - from the policy engine { action, matchedRule, message }
 * @param {Object} requestBody      - original request body
 * @returns {Object} { decision, policyRule, message, requestBody (potentially redacted), redactionCount }
 */
function decide(inspectionReport, policyResult, requestBody) {
  const action = policyResult.action;

  // ── BLOCK ──────────────────────────────────────────────────────────
  if (action === 'block') {
    return {
      decision: DECISIONS.BLOCK,
      policyRule: policyResult.matchedRule,
      message: policyResult.message,
      requestBody,
      redactionCount: 0,
    };
  }

  // ── ESCALATE (require_approval) ────────────────────────────────────
  if (action === 'require_approval') {
    return {
      decision: DECISIONS.ESCALATE,
      policyRule: policyResult.matchedRule,
      message: policyResult.message,
      requestBody,
      redactionCount: 0,
    };
  }

  // ── REDACT ─────────────────────────────────────────────────────────
  if (action === 'redact') {
    const { messages: redactedMessages, totalRedactions } = redactMessages(requestBody.messages);
    return {
      decision: DECISIONS.REDACT,
      policyRule: policyResult.matchedRule,
      message: policyResult.message,
      requestBody: { ...requestBody, messages: redactedMessages },
      redactionCount: totalRedactions,
    };
  }

  // ── Auto-redact: if PII found and policy says allow/flag, redact anyway ─
  if (action === 'flag' || action === 'allow') {
    const piiCheck = inspectionReport.checks.find((c) => c.inspector === 'pii' && !c.passed);
    const hasSecrets = piiCheck?.metadata?.secretCount > 0;

    // If secrets detected, auto-redact regardless of policy
    if (hasSecrets) {
      const { messages: redactedMessages, totalRedactions } = redactMessages(requestBody.messages);
      return {
        decision: DECISIONS.REDACT,
        policyRule: 'auto-redact-secrets',
        message: 'Secrets auto-redacted before forwarding to provider',
        requestBody: { ...requestBody, messages: redactedMessages },
        redactionCount: totalRedactions,
      };
    }
  }

  // ── Also check: if pipeline said blocked but policy didn't explicitly block ─
  if (inspectionReport.status === 'blocked' && (action !== 'allow' || !policyResult.matchedRule)) {
    return {
      decision: DECISIONS.BLOCK,
      policyRule: policyResult.matchedRule || 'pipeline-severity',
      message: 'Request blocked by inspection pipeline (critical severity)',
      requestBody,
      redactionCount: 0,
    };
  }

  // ── ALLOW ──────────────────────────────────────────────────────────
  return {
    decision: DECISIONS.ALLOW,
    policyRule: policyResult.matchedRule,
    message: policyResult.message,
    requestBody,
    redactionCount: 0,
  };
}

module.exports = { decide, DECISIONS };
