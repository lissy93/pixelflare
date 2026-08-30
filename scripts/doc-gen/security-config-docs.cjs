#!/usr/bin/env node
/**
 * Security Config Docs Generator
 * > Generates security configuration docs including CSP, CORS, rate limiting, and headers.
 * Inputs: packages/config/src/security.ts, packages/config/src/headers.ts
 * Outputs: packages/docs/develop/reference/security-config.md
 */

const fs = require('fs');
const path = require('path');
const { writeDoc } = require('./lib/write-doc.cjs');

const SCRIPT_DIR = __dirname;
const PROJECT_ROOT = path.resolve(SCRIPT_DIR, '../..');

const log = (msg, indent = 0) => console.log('  '.repeat(indent) + msg);

const extractAllConstants = (filePath) => {
  const content = fs.readFileSync(filePath, 'utf-8');
  const constants = [];
  const lines = content.split('\n');

  for (let i = 0; i < lines.length; i++) {
    const match = lines[i].match(/^export const (\w+)\s*[:=]\s*/);
    if (!match) continue;

    const name = match[1];

    // Extract JSDoc comment
    let comment = '';
    for (let j = i - 1; j >= 0; j--) {
      const line = lines[j].trim();
      if (line.startsWith('/**')) {
        for (let k = j; k < i; k++) {
          const l = lines[k].trim();
          if (l === '/**' || l === '*/') continue;
          if (l.startsWith('*')) comment += l.substring(1).trim() + ' ';
        }
        break;
      }
      if (line.startsWith('//') && !line.startsWith('// ===')) {
        comment = line.substring(2).trim();
        break;
      }
      if (line === '' || line === '*/' || line.startsWith('*') || line.startsWith('export') || line.startsWith('// ===')) continue;
      break;
    }

    // Extract value (single or multiline)
    let value = '';
    let depth = 0;
    let started = false;
    for (let j = i; j < lines.length; j++) {
      const line = lines[j];
      if (!started && line.includes('=')) {
        value = line.substring(line.indexOf('=') + 1).trim();
        started = true;
      } else if (started) {
        value += '\n' + line;
      }

      depth += (line.match(/[{[(]/g) || []).length;
      depth -= (line.match(/[}\])]/g) || []).length;

      if (started && (line.includes(';') || line.includes('as const')) && depth === 0) break;
    }

    value = value.replace(/;$/, '').replace(/\s*as const\s*$/, '').trim();
    constants.push({ name, value, comment: comment.trim() });
  }

  return constants;
};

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
  let md = '';

  Object.entries(categories).forEach(([category, items]) => {
    md += `## ${category}\n\n`;

    items.forEach(({ name, value, comment }) => {
      md += `### \`${name}\`\n\n`;
      // Only show comment if it exists and isn't exactly the category name
      if (comment && comment !== category) {
        md += `${comment}\n\n`;
      }

      const isLong = value.length > 80 || value.includes('\n') || value.includes('{');
      if (isLong) {
        md += `\`\`\`typescript\n${value}\n\`\`\`\n\n`;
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
  md += `:::\n`;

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
    const securityConstants = extractAllConstants(securityInput);
    const headersConstants = extractAllConstants(headersInput);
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
