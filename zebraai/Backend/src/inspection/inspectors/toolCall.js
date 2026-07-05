/**
 * Tool-Call Validator
 *
 * If the chat completion request includes `tools` or `functions`,
 * validates them against the tenant's allow-list:
 *
 *  1. Function name must be in the allow-list.
 *  2. Parameters must pass simple type/value constraints defined in the allow-list.
 *  3. Unknown function names are blocked by default.
 *
 * Tenant config shape expected under `inspectionPolicy.toolCallRules`:
 *
 *   {
 *     "allowedTools": {
 *       "get_weather":    { "allowed": true },
 *       "send_email":     { "allowed": true, "requireApproval": true },
 *       "send_money":     { "allowed": true, "requireApproval": true,
 *                           "paramRules": {
 *                             "amount": { "type": "number", "max": 10000 }
 *                           }
 *                         },
 *       "delete_account": { "allowed": false }
 *     },
 *     "defaultAction": "block"   // "block" | "allow" | "flag"
 *   }
 */

const { createPassResult, createFailResult } = require('../types');

const INSPECTOR_NAME = 'toolCall';

/**
 * Validate a single tool/function against the allow-list.
 *
 * @param {string} fnName       - The function name
 * @param {Object} fnArgs       - Parsed arguments object (may be null)
 * @param {Object} toolCallRules - The tenant's tool call rules config
 * @returns {{ passed: boolean, severity: string, finding: string|null, requireApproval: boolean }}
 */
function validateSingleTool(fnName, fnArgs, toolCallRules) {
  const { allowedTools = {}, defaultAction = 'block' } = toolCallRules;
  const rule = allowedTools[fnName];

  // ── Unknown tool (not in allow-list) ──────────────────────────────
  if (!rule) {
    if (defaultAction === 'allow') {
      return { passed: true, severity: 'low', finding: null, requireApproval: false };
    }
    if (defaultAction === 'flag') {
      return {
        passed: false,
        severity: 'medium',
        finding: `Tool "${fnName}" is not in the allow-list (flagged)`,
        requireApproval: false,
      };
    }
    // default: block
    return {
      passed: false,
      severity: 'critical',
      finding: `Tool "${fnName}" is not in the allow-list (blocked)`,
      requireApproval: false,
    };
  }

  // ── Explicitly disallowed ─────────────────────────────────────────
  if (rule.allowed === false) {
    return {
      passed: false,
      severity: 'critical',
      finding: `Tool "${fnName}" is explicitly blocked`,
      requireApproval: false,
    };
  }

  // ── Parameter rules ───────────────────────────────────────────────
  if (rule.paramRules && fnArgs) {
    for (const [paramName, constraint] of Object.entries(rule.paramRules)) {
      const value = fnArgs[paramName];
      if (value === undefined) continue;

      // Type check
      if (constraint.type && typeof value !== constraint.type) {
        return {
          passed: false,
          severity: 'high',
          finding: `Tool "${fnName}": param "${paramName}" must be ${constraint.type}, got ${typeof value}`,
          requireApproval: false,
        };
      }

      // Numeric constraints
      if (constraint.type === 'number' || typeof value === 'number') {
        if (constraint.max !== undefined && value > constraint.max) {
          return {
            passed: false,
            severity: 'critical',
            finding: `Tool "${fnName}": param "${paramName}" value ${value} exceeds max ${constraint.max}`,
            requireApproval: rule.requireApproval || false,
          };
        }
        if (constraint.min !== undefined && value < constraint.min) {
          return {
            passed: false,
            severity: 'high',
            finding: `Tool "${fnName}": param "${paramName}" value ${value} below min ${constraint.min}`,
            requireApproval: false,
          };
        }
      }

      // Enum / allowed values
      if (constraint.enum && !constraint.enum.includes(value)) {
        return {
          passed: false,
          severity: 'high',
          finding: `Tool "${fnName}": param "${paramName}" value "${value}" not in allowed values [${constraint.enum.join(', ')}]`,
          requireApproval: false,
        };
      }
    }
  }

  // ── Requires approval (passed validation but flagged for review) ──
  if (rule.requireApproval) {
    return {
      passed: false,
      severity: 'high',
      finding: `Tool "${fnName}" requires human approval before execution`,
      requireApproval: true,
    };
  }

  return { passed: true, severity: 'low', finding: null, requireApproval: false };
}

/**
 * Extract tool/function definitions from the request body.
 * Handles both OpenAI's `tools` array and legacy `functions` array.
 *
 * @param {Object} requestBody - The chat completion request body
 * @returns {Array<{ name: string, arguments: Object|null }>}
 */
function extractToolCalls(requestBody) {
  const tools = [];

  // OpenAI tools format
  if (Array.isArray(requestBody.tools)) {
    for (const tool of requestBody.tools) {
      if (tool.type === 'function' && tool.function) {
        tools.push({
          name: tool.function.name,
          arguments: null, // definitions don't have args; calls do
        });
      }
    }
  }

  // Check messages for assistant tool_calls (the actual invocations)
  if (Array.isArray(requestBody.messages)) {
    for (const msg of requestBody.messages) {
      if (msg.role === 'assistant' && Array.isArray(msg.tool_calls)) {
        for (const call of msg.tool_calls) {
          if (call.type === 'function' && call.function) {
            let args = null;
            try {
              args = typeof call.function.arguments === 'string'
                ? JSON.parse(call.function.arguments)
                : call.function.arguments;
            } catch { /* keep null */ }

            tools.push({ name: call.function.name, arguments: args });
          }
        }
      }
    }
  }

  // Legacy functions format
  if (Array.isArray(requestBody.functions)) {
    for (const fn of requestBody.functions) {
      tools.push({ name: fn.name, arguments: null });
    }
  }

  return tools;
}

/**
 * Run tool-call validation on the request.
 *
 * @param {Object} requestBody   - The full chat completion request body
 * @param {Object} toolCallRules - Tenant's toolCallRules config
 * @returns {InspectionResult}
 */
function inspect(requestBody, toolCallRules) {
  if (!toolCallRules) {
    return createPassResult(INSPECTOR_NAME);
  }

  const toolCalls = extractToolCalls(requestBody);

  // No tools in request — nothing to validate
  if (toolCalls.length === 0) {
    const result = createPassResult(INSPECTOR_NAME);
    result.metadata = { toolsChecked: 0 };
    return result;
  }

  const findings = [];
  let highestSeverity = 'low';
  const severityRank = { low: 0, medium: 1, high: 2, critical: 3 };
  const validatedTools = [];
  let requiresApproval = false;

  for (const tool of toolCalls) {
    const result = validateSingleTool(tool.name, tool.arguments, toolCallRules);
    validatedTools.push({ name: tool.name, ...result });

    if (!result.passed && result.finding) {
      findings.push(result.finding);
      if (severityRank[result.severity] > severityRank[highestSeverity]) {
        highestSeverity = result.severity;
      }
    }
    if (result.requireApproval) {
      requiresApproval = true;
    }
  }

  if (findings.length === 0) {
    const result = createPassResult(INSPECTOR_NAME);
    result.metadata = { toolsChecked: toolCalls.length, validatedTools };
    return result;
  }

  return createFailResult(INSPECTOR_NAME, highestSeverity, findings, {
    toolsChecked: toolCalls.length,
    validatedTools,
    requiresApproval,
  });
}

module.exports = { inspect, extractToolCalls, validateSingleTool, INSPECTOR_NAME };
