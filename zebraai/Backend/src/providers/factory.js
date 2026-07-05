/**
 * Provider Factory
 *
 * Returns the appropriate provider adapter based on tenant configuration.
 * Supports: openai, anthropic
 */

const openaiProvider = require('./openai');
const anthropicProvider = require('./anthropic');
const { GatewayError } = require('../utils/errors');

const PROVIDERS = {
  openai: openaiProvider,
  anthropic: anthropicProvider,
};

/**
 * Get a provider adapter by name.
 *
 * @param {string} providerName - The provider name ("openai" or "anthropic")
 * @returns {Object} The provider module with a `chatCompletion` method
 * @throws {GatewayError} If provider is not supported
 */
function getProvider(providerName) {
  const provider = PROVIDERS[providerName];
  if (!provider) {
    throw new GatewayError(
      `Unsupported provider: "${providerName}". Supported providers: ${Object.keys(PROVIDERS).join(', ')}`,
      400,
      'unsupported_provider'
    );
  }
  return provider;
}

/**
 * List all supported provider names.
 */
function listProviders() {
  return Object.keys(PROVIDERS);
}

module.exports = {
  getProvider,
  listProviders,
};
