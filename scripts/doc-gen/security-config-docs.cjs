#!/usr/bin/env node
/**
 * Security Config Docs Generator
 * > Generates security configuration docs including CSP, CORS, rate limiting, and headers.
 * Inputs: packages/config/src/security.ts, packages/config/src/headers.ts
 * Outputs: packages/docs/develop/reference/security-config.md
 */

const fs = require('fs');
const path = require('path');
const prettier = require('prettier');
const { parseConstants } = require('./lib/ts-constants.cjs');
const { writeDoc } = require('./lib/write-doc.cjs');

const SCRIPT_DIR = __dirname;
const PROJECT_ROOT = path.resolve(SCRIPT_DIR, '../..');

const log = (msg, indent = 0) => console.log('  '.repeat(indent) + msg);

const categorize = (constants) => {
  const categories = {
    'Rate Limiting': [],
    'Input Validation': [],
    'Content Validation': [],
    'Content Security Policy': [],
    'Security Headers': [],
    'CORS Configuration': [],
    'Cache Control': [],
    'Content Disposition': [],
    'Custom Application Headers': [],
    'Legacy Headers': [],
    'Header Sets': [],
  };

  constants.forEach(c => {
    if (c.name.startsWith('RATE_LIMIT_')) categories['Rate Limiting'].push(c);
    else if (c.name.match(/PATH_TRAVERSAL|MAX_PATH_DEPTH|BLOCKED_FILENAME/)) categories['Input Validation'].push(c);
    else if (c.name.match(/^X_REQUEST|^X_MOCK|^X_VARIANT|^X_IMAGE/)) categories['Custom Application Headers'].push(c);
    else if (c.name.match(/IMAGE_MAGIC|MAX_IMAGE|MIN_IMAGE|CONTENT_TYPE_DETECTION/)) categories['Content Validation'].push(c);
    else if (c.name.startsWith('CSP_')) categories['Content Security Policy'].push(c);
    else if (c.name.startsWith('CORS_')) categories['CORS Configuration'].push(c);
    else if (c.name.startsWith('CACHE_CONTROL_')) categories['Cache Control'].push(c);
    else if (c.name.startsWith('CONTENT_DISPOSITION_')) categories['Content Disposition'].push(c);
    else if (c.name.match(/PRAGMA|EXPIRES/)) categories['Legacy Headers'].push(c);
    else if (c.name.match(/_HEADERS|HSTS_HEADER/)) categories['Header Sets'].push(c);
    else if (c.name.match(/X_FRAME|X_CONTENT|STRICT_TRANSPORT|REFERRER_POLICY|PERMISSIONS_POLICY|CROSS_ORIGIN/)) categories['Security Headers'].push(c);
  });

  return Object.fromEntries(Object.entries(categories).filter(([, items]) => items.length > 0));
};

const generateMarkdown = (categories, totalCount) => {
  // Prettier would add `;` to bare values in ts blocks, so this section is left unformatted
  let md = '<!-- prettier-ignore-start -->\n\n';

  Object.entries(categories).forEach(([category, items]) => {
    md += `## ${category}\n\n`;

    items.forEach(({ name, value, description }) => {
      md += `### \`${name}\`\n\n`;
      if (description) md += `${description}\n\n`;

      const isLong = value.length > 80 || /[\n{`]/.test(value);
      if (isLong) {
        md += `\`\`\`ts\n${value}\n\`\`\`\n\n`;
      } else {
        md += `**Value:** \`${value}\`\n\n`;
      }
    });

    md += `---\n\n`;
  });

  const categoryCount = Object.keys(categories).length;
  md += `:::info Security Configuration\n`;
  md += `**${totalCount} security constants** across **${categoryCount} categories**\n\n`;
  md += `Auto-generated from [\`config/src/security.ts\`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/security.ts) and [\`config/src/headers.ts\`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/headers.ts). Run \`pnpm docs:gen\` to update.\n\n`;
  md += `Last updated: ${new Date().toISOString().split('T')[0]}\n`;
  md += `:::\n\n`;
  md += `<!-- prettier-ignore-end -->\n`;

  return md;
};

const injectIntoTemplate = (templatePath, generatedContent) => {
  const template = fs.readFileSync(templatePath, 'utf-8');
  const beginMarker = '<!-- START_security-config -->';
  const endMarker = '<!-- END_security-config -->';

  const beginIndex = template.indexOf(beginMarker);
  const endIndex = template.indexOf(endMarker);

  if (beginIndex === -1 || endIndex === -1) {
    throw new Error('Security config markers not found in template file');
  }

  const before = template.substring(0, beginIndex + beginMarker.length);
  const after = template.substring(endIndex);

  return `${before}\n${generatedContent}${after}`;
};

const main = async () => {
  const securityInput = path.resolve(PROJECT_ROOT, 'packages/config/src/security.ts');
  const headersInput = path.resolve(PROJECT_ROOT, 'packages/config/src/headers.ts');
  const output = path.resolve(PROJECT_ROOT, 'packages/docs/develop/reference/security-config.md');

  log('Generating security configuration documentation...');

  try {
    const prettierOptions = await prettier.resolveConfig(output);
    const securityConstants = await parseConstants(securityInput, prettierOptions);
    const headersConstants = await parseConstants(headersInput, prettierOptions);
    const allConstants = [...securityConstants, ...headersConstants];

    const categories = categorize(allConstants);
    const generatedContent = generateMarkdown(categories, allConstants.length);
    const finalContent = injectIntoTemplate(output, generatedContent);

    const changed = await writeDoc(output, finalContent);

    log(changed ? '✓ Documentation updated' : '○ Documentation already up to date');
    log(`Output: ${output}`, 1);
    log(`Constants: ${allConstants.length}`, 1);
    log(`Categories: ${Object.keys(categories).length}`, 1);
    log(`Lines: ${finalContent.split('\n').length}`, 1);
  } catch (error) {
    log('✗ Error: ' + error.message);
    process.exit(1);
  }
};

main();
