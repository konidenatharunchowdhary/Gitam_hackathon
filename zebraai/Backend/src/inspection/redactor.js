/**
 * Redaction Engine
 *
 * Replaces detected PII and secrets in message content with
 * safe placeholder tokens before forwarding to the LLM provider.
 *
 * Uses the same regex patterns from the PII inspector to ensure
 * consistency between detection and redaction.
 */

const REDACTION_PATTERNS = [
  { regex: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, replacement: '[EMAIL_REDACTED]' },
  { regex: /(?:\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g, replacement: '[PHONE_REDACTED]' },
  { regex: /\b\d{3}[-\s]?\d{2}[-\s]?\d{4}\b/g, replacement: '[SSN_REDACTED]' },
  { regex: /\b(?:\d{4}[-\s]?){3}\d{4}\b/g, replacement: '[CARD_REDACTED]' },
  // Secrets
  { regex: /\b(AKIA[0-9A-Z]{16})\b/g, replacement: '[AWS_KEY_REDACTED]' },
  { regex: /\bsk-[A-Za-z0-9_-]{20,}\b/g, replacement: '[API_KEY_REDACTED]' },
  { regex: /\bsk-ant-[A-Za-z0-9_-]{20,}\b/g, replacement: '[API_KEY_REDACTED]' },
  { regex: /\b(ghp_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{22,})\b/g, replacement: '[GITHUB_TOKEN_REDACTED]' },
  { regex: /\b[sr]k_(test|live)_[A-Za-z0-9]{20,}\b/g, replacement: '[STRIPE_KEY_REDACTED]' },
  { regex: /-----BEGIN\s+(RSA\s+)?PRIVATE\s+KEY-----[\s\S]*?-----END\s+(RSA\s+)?PRIVATE\s+KEY-----/g, replacement: '[PRIVATE_KEY_REDACTED]' },
];

/**
 * Redact PII and secrets from a single string.
 * @param {string} text
 * @returns {{ text: string, redactionCount: number }}
 */
function redactText(text) {
  if (!text || typeof text !== 'string') return { text: text || '', redactionCount: 0 };

  let redactionCount = 0;
  let result = text;

  for (const pattern of REDACTION_PATTERNS) {
    const before = result;
    // Reset lastIndex for global regexes
    pattern.regex.lastIndex = 0;
    result = result.replace(pattern.regex, () => {
      redactionCount++;
      return pattern.replacement;
    });
    // Reset for next use
    pattern.regex.lastIndex = 0;
  }

  return { text: result, redactionCount };
}

/**
 * Redact PII/secrets from all messages in a chat completion request.
 * Returns a new messages array with redacted content (does not mutate original).
 *
 * @param {Array} messages - chat completion messages array
 * @returns {{ messages: Array, totalRedactions: number }}
 */
function redactMessages(messages) {
  let totalRedactions = 0;

  const redactedMessages = messages.map((msg) => {
    if (!msg.content || typeof msg.content !== 'string') {
      return { ...msg };
    }
    const { text, redactionCount } = redactText(msg.content);
    totalRedactions += redactionCount;
    return { ...msg, content: text };
  });

  return { messages: redactedMessages, totalRedactions };
}

module.exports = { redactText, redactMessages };
