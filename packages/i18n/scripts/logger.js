/**
 * Shared logging utility with color and formatting support
 */

const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
  cyan: '\x1b[36m',
  gray: '\x1b[90m',
};

function color(text, colorCode = '') {
  return colorCode ? `${colorCode}${text}${colors.reset}` : text;
}

export const log = (...args) => console.log(...args);

export const logger = {
  colors,
  color,

  info: (text) => log(color('ℹ️  ' + text, colors.cyan)),
  success: (text) => log(color('✅ ' + text, colors.green)),
  error: (text) => log(color('❌ ' + text, colors.red)),
  warn: (text) => log(color('⚠️  ' + text, colors.yellow)),

  line: (char = '─', length = 50) => log(color(char.repeat(length), colors.gray)),

  title: (text) => log('\n' + color(text, colors.bright + colors.cyan) + '\n'),

  item: (text, indent = 0) => log('  '.repeat(indent) + text),

  number: (num) => color(num.toString(), colors.bright),

  status: (isOk, okText, errorText) => {
    const emoji = isOk ? '✅' : '❌';
    const text = isOk ? okText : errorText;
    const colorCode = isOk ? colors.green : colors.red;
    log(`${emoji} ${color(text, colorCode)}`);
  },

  summary: (emoji, text, count, colorCode) => {
    log(`${emoji} ${text}: ${color(count, colorCode)}`);
  },
};
