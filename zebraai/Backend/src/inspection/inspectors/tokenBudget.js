/**
 * Token Budget Inspector
 *
 * Estimates the token count of the request and checks it against
 * the tenant's configured maximum tokens per request.
 */

const { createPassResult, createFailResult } = require('../types');
const { estimateMessagesTokens } = require('../../utils/tokenCounter');

const INSPECTOR_NAME = 'tokenBudget';

/**
 * Run token budget inspection on the request messages.
 * @param {Array}  messages           - Chat completion messages array
 * @param {number} maxTokensPerRequest - Tenant's configured token limit
 * @returns {InspectionResult}
 */
function inspect(messages, maxTokensPerRequest) {
  if (!maxTokensPerRequest || maxTokensPerRequest <= 0) {
    // No limit configured — pass
    return createPassResult(INSPECTOR_NAME);
  }

  const estimatedTokens = estimateMessagesTokens(messages);
  const utilizationPct = Math.round((estimatedTokens / maxTokensPerRequest) * 100);

  if (estimatedTokens > maxTokensPerRequest) {
    return createFailResult(
      INSPECTOR_NAME,
      'critical',
      [
        `Estimated token count (${estimatedTokens}) exceeds limit (${maxTokensPerRequest}) — ${utilizationPct}% utilization`,
      ],
      {
        estimatedTokens,
        maxTokensPerRequest,
        utilizationPct,
        overBy: estimatedTokens - maxTokensPerRequest,
      }
    );
  }

  // Pass but include utilization info in metadata
  const result = createPassResult(INSPECTOR_NAME);
  result.metadata = {
    estimatedTokens,
    maxTokensPerRequest,
    utilizationPct,
  };
  return result;
}

module.exports = { inspect, INSPECTOR_NAME };
