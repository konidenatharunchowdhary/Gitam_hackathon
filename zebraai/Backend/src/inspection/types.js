/**
 * Inspection result type definitions.
 *
 * Every inspector returns an InspectionResult object.
 * The pipeline aggregates them into an InspectionReport.
 */

/**
 * @typedef {'low' | 'medium' | 'high' | 'critical'} Severity
 */

/**
 * @typedef {Object} InspectionResult
 * @property {string}   inspector  - Name of the inspector (e.g. "pii", "promptInjection")
 * @property {boolean}  passed     - Whether the check passed (no issues found)
 * @property {Severity} severity   - Highest severity of findings
 * @property {string[]} findings   - Human-readable list of findings
 * @property {Object}   metadata   - Inspector-specific additional data
 */

/**
 * @typedef {Object} InspectionReport
 * @property {'passed' | 'flagged' | 'blocked'} status   - Overall status
 * @property {InspectionResult[]}                checks   - Individual inspector results
 * @property {number}                            duration_ms - Total inspection time in ms
 */

/**
 * Create a passing inspection result.
 */
function createPassResult(inspector) {
  return {
    inspector,
    passed: true,
    severity: 'low',
    findings: [],
    metadata: {},
  };
}

/**
 * Create a failing inspection result.
 */
function createFailResult(inspector, severity, findings, metadata = {}) {
  return {
    inspector,
    passed: false,
    severity,
    findings,
    metadata,
  };
}

/**
 * Determine the overall status from a list of inspection results.
 * - If any result has severity "critical" → "blocked"
 * - If any result failed (but not critical) → "flagged"
 * - Otherwise → "passed"
 */
function determineOverallStatus(results) {
  const hasCritical = results.some((r) => !r.passed && r.severity === 'critical');
  if (hasCritical) return 'blocked';

  const hasFailed = results.some((r) => !r.passed);
  if (hasFailed) return 'flagged';

  return 'passed';
}

module.exports = {
  createPassResult,
  createFailResult,
  determineOverallStatus,
};
