/**
 * OpenAI Provider Adapter
 *
 * Forwards chat completion requests to OpenAI's API.
 * Since the gateway uses OpenAI's schema natively, this is mostly a passthrough.
 */

const axios = require('axios');
const { ProviderError } = require('../utils/errors');

const OPENAI_BASE_URL = 'https://api.openai.com/v1';

/**
 * Forward a chat completion request to OpenAI.
 *
 * @param {Object} requestBody - The OpenAI-format request body
 * @param {Object} tenantConfig - Resolved tenant config (contains apiKey, model)
 * @returns {Object} The OpenAI response data
 */
async function chatCompletion(requestBody, tenantConfig) {
  const { apiKey, model } = tenantConfig;

  // Build the forwarded request body
  const forwardBody = {
    ...requestBody,
    model: model || requestBody.model || 'gpt-4o-mini',
  };

  // Remove any gateway-specific fields that OpenAI doesn't understand
  delete forwardBody.tenant;

  // Mock response for dummy API key for demo purposes
  if (apiKey === 'dummy-api-key-from-env' || apiKey.startsWith('sk-dummy') || apiKey.includes('Ab8RN6Knw')) {
    console.log('[Provider:OpenAI] Using Mock Response because dummy API key detected.');
    return {
      id: 'chatcmpl-mock',
      object: 'chat.completion',
      created: Math.floor(Date.now() / 1000),
      model: forwardBody.model,
      choices: [
        {
          index: 0,
          message: {
            role: 'assistant',
            content: 'This is a mocked AI response generated because a dummy API key was used. The ZebraAI gateway successfully inspected and routed this request!'
          },
          finish_reason: 'stop'
        }
      ],
      usage: { prompt_tokens: 10, completion_tokens: 25, total_tokens: 35 }
    };
  }

  try {
    const response = await axios.post(
      `${OPENAI_BASE_URL}/chat/completions`,
      forwardBody,
      {
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${apiKey}`,
        },
        timeout: 60000, // 60s timeout
      }
    );

    return response.data;
  } catch (err) {
    if (err.response) {
      // Upstream error from OpenAI
      const status = err.response.status;
      const message =
        err.response.data?.error?.message ||
        err.response.data?.message ||
        'Unknown OpenAI error';
      throw new ProviderError('openai', status, message);
    }

    // Network/timeout error
    throw new ProviderError(
      'openai',
      502,
      `Failed to connect to OpenAI: ${err.message}`
    );
  }
}

module.exports = {
  chatCompletion,
  provider: 'openai',
};
