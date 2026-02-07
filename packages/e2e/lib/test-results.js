/**
 * Tracks test results across all phases for final summary.
 * Tracks individual test results (variants, formats, transformations).
 */

class TestResults {
  constructor() {
    this.passed = [];
    this.failed = [];
    this.skipped = [];
  }

  /**
   * Records a passed test.
   */
  addPass(test) {
    this.passed.push(test);
  }

  /**
   * Records a failed test.
   */
  addFailure(test, error) {
    this.failed.push({ test, error });
  }

  /**
   * Records a skipped test.
   */
  addSkip(test, reason) {
    this.skipped.push({ test, reason });
  }

  /**
   * Gets total test count.
   */
  getTotal() {
    return this.passed.length + this.failed.length + this.skipped.length;
  }

  /**
   * Gets summary object.
   */
  getSummary() {
    return {
      total: this.getTotal(),
      passed: this.passed.length,
      failed: this.failed.length,
      skipped: this.skipped.length,
      passedTests: this.passed,
      failedTests: this.failed,
      skippedTests: this.skipped,
    };
  }

  /**
   * Gets all failed tests.
   */
  getFailures() {
    return this.failed;
  }

  /**
   * Checks if any tests failed.
   */
  hasFailures() {
    return this.failed.length > 0;
  }

  /**
   * Clears all results.
   */
  clear() {
    this.passed = [];
    this.failed = [];
    this.skipped = [];
  }
}

export default new TestResults();
