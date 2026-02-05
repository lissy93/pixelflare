/**
 * Colored console logger for test output.
 * Provides consistent, readable output with color coding.
 */

export const COLORS = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  dim: '\x1b[2m',

  // Foreground colors
  black: '\x1b[30m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[1;33m', // Bright yellow for better visibility
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m',
  white: '\x1b[37m',
  orange: '\x1b[1;33m', // Use bright yellow instead of orange for warnings (better visibility)

  // Background colors
  bgRed: '\x1b[41m',
  bgGreen: '\x1b[42m',
  bgYellow: '\x1b[43m',
  bgBlue: '\x1b[44m',
};

/**
 * Logs an informational message.
 */
export function info(message) {
  console.log(`${COLORS.blue}🛈  ${COLORS.reset}${message}`);
}

/**
 * Logs a success message with optional [PASSED] badge.
 */
export function success(message, showBadge = false) {
  const badge = showBadge ? ` ${COLORS.green}[PASSED]${COLORS.reset}` : '';
  console.log(`${COLORS.green}✓  ${COLORS.reset}${message}${badge}`);
}

/**
 * Logs an error message with optional [FAILED] badge.
 */
export function error(message, showBadge = false) {
  const badge = showBadge ? ` ${COLORS.red}[FAILED]${COLORS.reset}` : '';
  console.log(`${COLORS.red}✗  ${COLORS.reset}${message}${badge}`);
}

/**
 * Logs a warning message with optional [WARNING] badge.
 */
export function warn(message, showBadge = false) {
  const badge = showBadge ? ` ${COLORS.yellow}[WARNING]${COLORS.reset}` : '';
  console.log(`${COLORS.yellow}♺  ${COLORS.reset}${message}${badge}`);
}

/**
 * Logs a retry message.
 */
export function retry(message) {
  console.log(`${COLORS.yellow}↻  ${COLORS.reset}${message}`);
}

/**
 * Logs a skip message with optional [SKIPPED] badge.
 */
export function skip(message, showBadge = false) {
  const badge = showBadge ? ` ${COLORS.yellow}[SKIPPED]${COLORS.reset}` : '';
  console.log(`${COLORS.yellow}⊘  ${COLORS.reset}${message}${badge}`);
}

/**
 * Logs a failure message with optional [FAILED] badge.
 */
export function fail(message, showBadge = false) {
  const badge = showBadge ? ` ${COLORS.red}[FAILED]${COLORS.reset}` : '';
  console.log(`${COLORS.red}✗  ${message}${badge}${COLORS.reset}`);
}

/**
 * Logs a pass message with optional [PASSED] badge.
 */
export function pass(message, showBadge = false) {
  const badge = showBadge ? ` ${COLORS.green}[PASSED]${COLORS.reset}` : '';
  console.log(`${COLORS.green}✓  ${message}${badge}${COLORS.reset}`);
}

/**
 * Logs a dimmed detail message.
 */
export function detail(message) {
  console.log(`   ${COLORS.dim}${message}${COLORS.reset}`);
}

/**
 * Logs a test step header.
 */
export function step(message) {
  console.log(`\n${COLORS.cyan}${COLORS.bright}▶  ${message}${COLORS.reset}`);
}

/**
 * Logs a test phase header.
 */
export function phase(number, title) {
  console.log(
    `\n${COLORS.magenta}${COLORS.bright}━━━ Phase ${number}: ${title} ━━━${COLORS.reset}`
  );
}

/**
 * Logs progress (e.g., "5/10 Uploading image-3.png").
 */
export function progress(current, total, message) {
  console.log(`   ${COLORS.dim}[${current}/${total}]${COLORS.reset} ${message}`);
}

/**
 * Logs a divider line.
 */
export function divider() {
  console.log(`${COLORS.dim}${'─'.repeat(60)}${COLORS.reset}`);
}

/**
 * Logs a summary table row.
 */
export function summaryRow(label, value, isSuccess = true) {
  const color = isSuccess ? COLORS.green : COLORS.red;
  console.log(`   ${label.padEnd(32)}${color}${value}${COLORS.reset}`);
}

/**
 * Logs raw message without formatting.
 */
export function raw(message) {
  console.log(message);
}

/**
 * Logs a debug message (only if DEBUG env var is set).
 */
export function debug(message) {
  if (process.env.DEBUG) {
    console.log(`${COLORS.dim}[DEBUG] ${message}${COLORS.reset}`);
  }
}

/**
 * Logs a [FAIL] badge in red.
 */
export function failBadge(message) {
  console.log(`${COLORS.red}[FAIL]${COLORS.reset} ${message}`);
}
