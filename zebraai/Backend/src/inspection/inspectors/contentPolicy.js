/**
 * Content Policy Inspector
 *
 * Checks message content against a configurable list of blocked keywords.
 * Performs case-insensitive whole-word matching.
 */

const { createPassResult, createFailResult } = require('../types');

const INSPECTOR_NAME = 'contentPolicy';

/**
 * Extract all text content from a messages array.
 */
function extractTextFromMessages(messages) {
  return messages
    .map((m) => m.content || '')
    .join('\n');
}

/**
 * Run content policy inspection on the request messages.
 * @param {Array}    messages        - Chat completion messages array
 * @param {string[]} blockedKeywords - List of blocked keywords/phrases
 * @returns {InspectionResult}
 */
function inspect(messages, blockedKeywords = []) {
  if (!blockedKeywords || blockedKeywords.length === 0) {
    return createPassResult(INSPECTOR_NAME);
  }

  const text = extractTextFromMessages(messages).toLowerCase();
  const findings = [];
  const matchedKeywords = [];

  for (const keyword of blockedKeywords) {
    const normalizedKeyword = keyword.toLowerCase().trim();
    if (!normalizedKeyword) continue;

    // Word-boundary matching to avoid false positives
    // e.g. "hack" should match "hack" but not "hackathon"
    const regex = new RegExp(`\\b${escapeRegex(normalizedKeyword)}\\b`, 'i');
    if (regex.test(text)) {
      matchedKeywords.push(keyword);
      findings.push(`Blocked keyword detected: "${keyword}"`);
    }
  }

  if (findings.length === 0) {
    return createPassResult(INSPECTOR_NAME);
  }

  return createFailResult(INSPECTOR_NAME, 'high', findings, {
    matchedKeywords,
    totalMatches: matchedKeywords.length,
  });
}

/**
 * Escape special regex characters in a string.
 */
function escapeRegex(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

module.exports = { inspect, INSPECTOR_NAME };
