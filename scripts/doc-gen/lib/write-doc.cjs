/**
 * Shared output writer for the documentation generators
 * Inputs: target path and generated markdown
 * Outputs: the file, formatted, written only when its content actually changed
 */

const fs = require('fs');
const path = require('path');
const prettier = require('prettier');

// Anchored, so real dates elsewhere in the docs still count as a change
const DATE_STAMPS = [/Last updated: \d{4}-\d{2}-\d{2}/g, /in [A-Z][a-z]{2} \d{4} from version/g];

const undated = (markdown) => DATE_STAMPS.reduce((text, stamp) => text.replace(stamp, ''), markdown);

/** Write a generated doc, returning whether it changed */
async function writeDoc(filePath, content) {
  const options = await prettier.resolveConfig(filePath);
  const formatted = await prettier.format(content, { ...options, filepath: filePath });

  const existing = fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf-8') : null;
  if (existing !== null && undated(existing) === undated(formatted)) {
    return false;
  }

  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, formatted, 'utf-8');
  return true;
}

module.exports = { writeDoc };
