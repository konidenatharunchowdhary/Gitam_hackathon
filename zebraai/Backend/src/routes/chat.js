/**
 * Chat Completions Route
 *
 * POST /v1/chat/completions
 *
 * The core proxy endpoint that:
 * 1. Validates the request body
 * 2. Runs the inspection pipeline (PII, injection, tool-call, tokens, content)
 * 3. Evaluates the policy rule engine
 * 4. Decision Layer maps it to Allow / Block / Redact / Escalate
 * 5. Logs to Audit Database
 * 6. Emits WebSocket event to live feed
 * 7. Blocks, holds, or forwards to Provider based on Decision
 */

const express = require('express');
const router = express.Router();

const { runInspection, getInspectorNames, getFindings } = require('../inspection/pipeline');
const policyEngine = require('../inspection/policyEngine');
const { decide, DECISIONS } = require('../inspection/decisionLayer');
const auditLogger = require('../db/auditLogger');
const escalationStore = require('../db/escalationStore');
const { getProvider } = require('../providers/factory');
const { InspectionBlockedError, ValidationError } = require('../utils/errors');

router.post('/', async (req, res, next) => {
  const startTime = Date.now();
  let providerResponse = null;
  let costEstimate = 0;
  let finalDecisionData = null;

  try {
    const tenant = req.tenant; // resolved by middleware (it's actually the project now)
    const body = req.body;
    const io = req.app.get('io');

    // ── 1. Validate Request Body ──────────────────────────────────────
    if (!body.messages || !Array.isArray(body.messages) || body.messages.length === 0) {
      throw new ValidationError('Request body must include a non-empty "messages" array.');
    }

    // ── 2. Run Inspection Pipeline ────────────────────────────────────
    const inspectionReport = await runInspection(body.messages, tenant, body);

    // ── 3. Evaluate Policy Rules ──────────────────────────────────────
    const policyResult = policyEngine.evaluate(tenant.id, inspectionReport);

    // ── 4. Decision Layer ─────────────────────────────────────────────
    finalDecisionData = decide(inspectionReport, policyResult, body);
    const { decision, policyRule, requestBody, redactionCount } = finalDecisionData;

    // ── 5. Setup Audit Log Details ────────────────────────────────────
    const inspectorNames = getInspectorNames(inspectionReport);
    const findings = getFindings(inspectionReport);
    const messagesPreview = body.messages.map(m => ({ role: m.role, content: m.content ? m.content.substring(0, 100) + '...' : '' }));

    const logData = {
      projectId: tenant.id,
      requestId: req.requestId,
      messagesPreview,
      decision,
      policyRule: policyRule || 'default',
      inspectionSummary: {
        status: inspectionReport.status,
        findings,
        redactionCount
      },
      providerUsed: tenant.provider,
      modelUsed: tenant.model || 'default',
      latencyMs: 0,
      promptTokens: 0,
      completionTokens: 0,
      costEstimate: 0,
      responseStatus: 200
    };

    // ── Helper to complete request logging and emit ────────────────────
    const finishAndLog = (status) => {
      logData.latencyMs = Date.now() - startTime;
      logData.responseStatus = status;
      logData.promptTokens = providerResponse?.usage?.prompt_tokens || 0;
      logData.completionTokens = providerResponse?.usage?.completion_tokens || 0;
      
      // Dummy cost calculation based on tokens
      logData.costEstimate = (logData.promptTokens * 0.000001) + (logData.completionTokens * 0.000002);

      const auditLogId = auditLogger.logRequest(logData);

      // Emit live feed event to dashboard
      if (io) {
        io.emit('audit:new', {
          id: auditLogId,
          project_id: tenant.id,
          project_name: tenant.name,
          request_id: logData.requestId,
          timestamp: new Date().toISOString(),
          decision: logData.decision,
          policy_rule: logData.policyRule,
          inspection_summary: JSON.stringify(logData.inspectionSummary),
          latency_ms: logData.latencyMs,
          cost_estimate: logData.costEstimate,
          messages_preview: JSON.stringify(logData.messagesPreview)
        });
      }

      return auditLogId;
    };

    // ── 6. Apply Decision ─────────────────────────────────────────────
    
    // Set basic headers
    res.setHeader('X-Inspection-Checks', inspectorNames.join(','));
    res.setHeader('X-Inspection-Findings', JSON.stringify(findings));
    res.setHeader('X-Inspection-Duration-Ms', String(inspectionReport.duration_ms));
    res.setHeader('X-Decision', decision);
    res.setHeader('X-Policy-Rule', policyRule || 'none');
    res.setHeader('X-Redaction-Count', String(redactionCount));

    if (decision === DECISIONS.BLOCK) {
      finishAndLog(403);
      throw new InspectionBlockedError({
        status: 'blocked',
        decision,
        policyRule,
        message: finalDecisionData.message,
        findings,
      });
    }

    if (decision === DECISIONS.ESCALATE) {
      const auditLogId = finishAndLog(202);
      
      // Save to escalation store
      escalationStore.createEscalation({
        auditLogId,
        projectId: tenant.id,
        requestBody: body,
        reason: finalDecisionData.message
      });

      return res.status(202).json({
        status: 'escalated',
        message: finalDecisionData.message,
        policy_rule: policyRule,
        _inspection: { status: 'escalated', findings },
        _gateway: { request_id: req.requestId }
      });
    }

    // REDACT or ALLOW -> Forward to provider
    // requestBody contains the redacted messages if decision is REDACT
    const provider = getProvider(tenant.provider);
    providerResponse = await provider.chatCompletion(requestBody, tenant);

    finishAndLog(200);

    const enrichedResponse = {
      ...providerResponse,
      _inspection: {
        decision,
        findings,
        redaction_count: redactionCount,
        duration_ms: inspectionReport.duration_ms,
      },
      _gateway: {
        request_id: req.requestId,
      },
    };

    return res.status(200).json(enrichedResponse);

  } catch (err) {
    if (finalDecisionData) {
      // If we failed after deciding, update the log (skip for blocks as they are expected errors)
      if (finalDecisionData.decision !== DECISIONS.BLOCK) {
         // simplified logging for unexpected errors
      }
    }
    next(err);
  }
});

module.exports = router;
