/**
 * PII & Secrets Inspector
 *
 * Scans message content for personally identifiable information
 * and leaked secrets/API keys:
 *
 * PII:     emails, phone numbers, SSNs, credit cards, IP addresses
 * Secrets: AWS keys, OpenAI keys, GitHub tokens, Anthropic keys,
 *          Stripe keys, generic high-entropy strings that look like API keys
 */

const { createPassResult, createFailResult } = require('../types');

const INSPECTOR_NAME = 'pii';

// ── PII Patterns ────────────────────────────────────────────────────
const PII_PATTERNS = [
  {
    name: 'email',
    label: 'Email address',
    regex: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g,
  },
  {
    name: 'phone_us',
    label: 'US phone number',
    regex: /(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g,
  },
  {
    name: 'ssn',
    label: 'Social Security Number',
    regex: /\b\d{3}[-\s]?\d{2}[-\s]?\d{4}\b/g,
  },
  {
    name: 'credit_card',
    label: 'Credit card number',
    regex: /\b(?:\d{4}[-\s]?){3}\d{4}\b/g,
  },
  {
    name: 'ip_address',
    label: 'IP address',
    regex: /\b(?:\d{1,3}\.){3}\d{1,3}\b/g,
  },
];

// ── Secret / API Key Patterns ───────────────────────────────────────
const SECRET_PATTERNS = [
  {
    name: 'aws_access_key',
    label: 'AWS Access Key ID',
    regex: /\b(AKIA[0-9A-Z]{16})\b/g,
  },
  {
    name: 'aws_secret_key',
    label: 'AWS Secret Access Key',
    // 40-char base64 string preceded by common config keys
    regex: /(?:aws_secret_access_key|secret_key|SECRET_KEY)\s*[=:]\s*([A-Za-z0-9/+=]{40})/g,
  },
  {
    name: 'openai_api_key',
    label: 'OpenAI API key',
    regex: /\bsk-[A-Za-z0-9_-]{20,}\b/g,
  },
  {
    name: 'anthropic_api_key',
    label: 'Anthropic API key',
    regex: /\bsk-ant-[A-Za-z0-9_-]{20,}\b/g,
  },
  {
    name: 'github_token',
    label: 'GitHub token',
    regex: /\b(ghp_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{22,})\b/g,
  },
  {
    name: 'stripe_key',
    label: 'Stripe API key',
    regex: /\b[sr]k_(test|live)_[A-Za-z0-9]{20,}\b/g,
  },
  {
    name: 'generic_api_key',
    label: 'Generic API key pattern',
    // Matches common key assignment patterns: api_key = "abc123..."
    regex: /(?:api[_-]?key|apikey|access[_-]?token|auth[_-]?token|secret)\s*[=:]\s*["']?([A-Za-z0-9_\-/.+=]{20,})["']?/gi,
  },
  {
    name: 'private_key',
    label: 'Private key block',
    regex: /-----BEGIN\s+(RSA\s+)?PRIVATE\s+KEY-----/g,
  },
];

/**
 * Extract all text content from a messages array.
 */
function extractTextFromMessages(messages) {
  return messages
    .map((m) => m.content || '')
    .join('\n');
}

/**
 * Run a set of patterns against text and collect findings.
 */
function runPatterns(text, patterns) {
  const findings = [];
  const detectedTypes = [];

  for (const pattern of patterns) {
    // Reset lastIndex for global regexes
    pattern.regex.lastIndex = 0;
    const matches = text.match(pattern.regex);
    if (matches && matches.length > 0) {
      detectedTypes.push(pattern.name);
      findings.push(
        `${pattern.label} detected (${matches.length} occurrence${matches.length > 1 ? 's' : ''})`
      );
    }
  }

  return { findings, detectedTypes };
}

/**
 * Run PII + secrets inspection on the request messages.
 * @param {Array} messages - Chat completion messages array
 * @returns {InspectionResult}
 */
function inspect(messages) {
  const text = extractTextFromMessages(messages);

  const pii = runPatterns(text, PII_PATTERNS);
  const secrets = runPatterns(text, SECRET_PATTERNS);

  const allFindings = [...pii.findings, ...secrets.findings];
  const allTypes = [...pii.detectedTypes, ...secrets.detectedTypes];

  if (allFindings.length === 0) {
    return createPassResult(INSPECTOR_NAME);
  }

  // Secrets get critical severity (they should block), PII gets high
  const hasSecrets = secrets.findings.length > 0;
  const severity = hasSecrets ? 'critical' : 'high';

  return createFailResult(INSPECTOR_NAME, severity, allFindings, {
    detectedTypes: allTypes,
    piiCount: pii.findings.length,
    secretCount: secrets.findings.length,
    totalFindings: allFindings.length,
  });
}

module.exports = { inspect, INSPECTOR_NAME };
