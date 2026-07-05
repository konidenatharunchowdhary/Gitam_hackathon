/**
 * API Key Generator
 *
 * Generates cryptographically secure project API keys.
 * Format: proj_<32 random hex chars>
 */

const crypto = require('crypto');

function generateApiKey() {
  return `proj_${crypto.randomBytes(24).toString('hex')}`;
}

function generateId() {
  return crypto.randomBytes(12).toString('hex');
}

module.exports = { generateApiKey, generateId };
