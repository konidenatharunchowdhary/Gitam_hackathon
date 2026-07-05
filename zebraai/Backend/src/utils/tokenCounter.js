/**
 * Approximate token counter for LLM requests.
 *
 * Uses a simple heuristic: ~4 characters per token (OpenAI average).
 * This is intentionally approximate — for exact counts you'd use tiktoken.
 */

/**
 * Estimate the token count of a string.
 * @param {string} text
 * @returns {number} Estimated token count
 */
function estimateTokens(text) {
  if (!text || typeof text !== 'string') return 0;
  // Average ~4 chars per token for English text
  return Math.ceil(text.length / 4);
}

/**
 * Estimate the total tokens across all messages in a chat completion request.
 * Accounts for role/name overhead (~4 tokens per message for framing).
 * @param {Array<{role: string, content: string}>} messages
 * @returns {number} Estimated total tokens
 */
function estimateMessagesTokens(messages) {
  if (!Array.isArray(messages)) return 0;

  let totalTokens = 0;
  for (const msg of messages) {
    // ~4 tokens of overhead per message (role, delimiters)
    totalTokens += 4;
    if (msg.content) {
      totalTokens += estimateTokens(msg.content);
    }
    if (msg.name) {
      totalTokens += estimateTokens(msg.name);
    }
  }
  // ~2 tokens for the reply priming
  totalTokens += 2;

  return totalTokens;
}

module.exports = {
  estimateTokens,
  estimateMessagesTokens,
};
