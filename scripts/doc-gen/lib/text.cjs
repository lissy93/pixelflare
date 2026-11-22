/**
 * Shared text helpers for the doc generators
 * Inputs: file names, raw comment text, or a TypeScript AST node and its source file
 * Outputs: headings and one-line summaries, ready to drop into the docs
 */

const ts = require('typescript');

const ACRONYMS = new Set(['ai', 'api', 'mcp', 'mime', 'ui']);

/** Turn a name like "image-details" into a heading like "Image Details" */
const titleCase = (name) =>
  name
    .split('-')
    .map((w) => (ACRONYMS.has(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(' ');

// Title lines like "BarChart Component" just repeat the name
const TITLE_LINE = /^[\w &'-]+ (Component|Page)$/;
const LIST_ITEM = /^([-*•]|\d+\.)\s/;

/** Turn a doc comment into a one sentence summary, or null if it has none */
const summarise = (comment) => {
  const lines = comment
    .replace(/^\/\*+|\*+\/$/g, '')
    .split('\n')
    .map((line) => line.replace(/^\s*\*\s?/, '').trim());
  while (lines.length && !lines[0]) lines.shift();
  if (TITLE_LINE.test(lines[0] || '')) lines.shift();
  while (lines.length && !lines[0]) lines.shift();

  let text = '';
  for (const line of lines) {
    if (!line || line.startsWith('@') || LIST_ITEM.test(line)) break;
    // A capitalised line after one with no trailing punctuation is a new thought
    if (text && /[\w)]$/.test(text) && /^[A-Z(]/.test(line)) break;
    text += (text ? ' ' : '') + line;
    if (line.endsWith(':')) break;
  }

  const sentence = text.replace(/^\w+ - /, '').match(/^.*?[.!?](?=\s+[A-Z(]|$)|^.*/)[0];
  const summary = sentence.replace(/[.:]$/, '').trim();
  return summary ? `${summary.charAt(0).toUpperCase()}${summary.slice(1)}.` : null;
};

/** Summary of the doc comment sitting directly above a node, if there is one */
const leadingDoc = (node, sourceFile) => {
  const text = sourceFile.getFullText();
  const comment = (ts.getLeadingCommentRanges(text, node.getFullStart()) || []).at(-1);
  if (!comment || !text.startsWith('/**', comment.pos)) return null;
  // A blank line between means it's a section comment, not this node's
  const gap = text.slice(comment.end, node.getStart(sourceFile));
  return gap.split('\n').length > 2 ? null : summarise(text.slice(comment.pos, comment.end));
};

module.exports = { titleCase, summarise, leadingDoc };
