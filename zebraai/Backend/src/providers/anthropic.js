/**
 * Anthropic Provider Adapter
 *
 * Handles schema translation between OpenAI's chat completions format
 * and Anthropic's Messages API format, in both directions.
 *
 * Request:  OpenAI format  →  Anthropic format
 * Response: Anthropic format  →  OpenAI format
 */

const axios = require('axios');
const { ProviderError } = require('../utils/errors');

const ANTHROPIC_BASE_URL = 'https://api.anthropic.com/v1';
const ANTHROPIC_VERSION = '2023-06-01';

// ── Request Translation (OpenAI → Anthropic) ────────────────────────

/**
 * Convert OpenAI-format messages to Anthropic format.
 * - Extracts system messages → Anthropic `system` param
 * - Keeps user/assistant messages in `messages` array
 */
function translateRequestToAnthropic(openaiBody, tenantConfig) {
  const { messages = [], temperature, max_tokens, top_p, stop } = openaiBody;
  const { model } = tenantConfig;

  // Extract system messages (Anthropic wants them as a separate field)
  const systemMessages = messages
    .filter((m) => m.role === 'system')
    .map((m) => m.content)
    .join('\n\n');

  // Keep only user and assistant messages
  const conversationMessages = messages
    .filter((m) => m.role !== 'system')
    .map((m) => ({
      role: m.role,
      content: m.content,
    }));

  // Build Anthropic request
  const anthropicBody = {
    model: model || 'claude-sonnet-4-20250514',
    messages: conversationMessages,
    max_tokens: max_tokens || 1024,
  };

  // Optional fields
  if (systemMessages) {
    anthropicBody.system = systemMessages;
  }
  if (temperature !== undefined) {
    anthropicBody.temperature = temperature;
  }
  if (top_p !== undefined) {
    anthropicBody.top_p = top_p;
  }
  if (stop) {
    anthropicBody.stop_sequences = Array.isArray(stop) ? stop : [stop];
  }

  return anthropicBody;
}

// ── Response Translation (Anthropic → OpenAI) ───────────────────────

/**
 * Convert Anthropic response to OpenAI chat completion format.
 */
function translateResponseToOpenAI(anthropicResponse) {
  const { id, model, content, usage, stop_reason } = anthropicResponse;

  // Map Anthropic stop_reason to OpenAI finish_reason
  const finishReasonMap = {
    end_turn: 'stop',
    max_tokens: 'length',
    stop_sequence: 'stop',
  };

  // Extract text content from Anthropic's content blocks
  const textContent = content
    .filter((block) => block.type === 'text')
    .map((block) => block.text)
    .join('');

  return {
    id: `chatcmpl-${id || Date.now()}`,
    object: 'chat.completion',
    created: Math.floor(Date.now() / 1000),
    model,
    choices: [
      {
        index: 0,
        message: {
          role: 'assistant',
          content: textContent,
        },
        finish_reason: finishReasonMap[stop_reason] || 'stop',
      },
    ],
    usage: {
      prompt_tokens: usage?.input_tokens || 0,
      completion_tokens: usage?.output_tokens || 0,
      total_tokens: (usage?.input_tokens || 0) + (usage?.output_tokens || 0),
    },
  };
}

// ── Main Function ───────────────────────────────────────────────────

/**
 * Forward a chat completion request to Anthropic (with translation).
 *
 * @param {Object} requestBody  - The OpenAI-format request body
 * @param {Object} tenantConfig - Resolved tenant config
 * @returns {Object} The response in OpenAI-compatible format
 */
async function chatCompletion(requestBody, tenantConfig) {
  const { apiKey } = tenantConfig;

  // Translate OpenAI request → Anthropic request
  const anthropicBody = translateRequestToAnthropic(requestBody, tenantConfig);

  try {
    const response = await axios.post(
      `${ANTHROPIC_BASE_URL}/messages`,
      anthropicBody,
      {
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey,
          'anthropic-version': ANTHROPIC_VERSION,
        },
        timeout: 60000, // 60s timeout
      }
    );

    // Translate Anthropic response → OpenAI format
    return translateResponseToOpenAI(response.data);
  } catch (err) {
    if (err.response) {
      const status = err.response.status;
      const message =
        err.response.data?.error?.message ||
        err.response.data?.message ||
        'Unknown Anthropic error';
      throw new ProviderError('anthropic', status, message);
    }

    throw new ProviderError(
      'anthropic',
      502,
      `Failed to connect to Anthropic: ${err.message}`
    );
  }
}

module.exports = {
  chatCompletion,
  translateRequestToAnthropic,
  translateResponseToOpenAI,
  provider: 'anthropic',
};
