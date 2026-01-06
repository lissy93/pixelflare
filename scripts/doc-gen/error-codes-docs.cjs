#!/usr/bin/env node
/**
 * Error Codes Docs Generator
 * > Generates documentation for API error codes and error classes.
 * Inputs: packages/api/src/lib/errors.ts
 * Outputs: packages/docs/develop/error-handling.md
 */

const fs = require('fs');
const path = require('path');

const SCRIPT_DIR = __dirname;
const PROJECT_ROOT = path.resolve(SCRIPT_DIR, '../..');

const parseArgs = () => {
  const args = process.argv.slice(2);
  const config = {
    input: path.resolve(PROJECT_ROOT, 'packages/api/src/lib/errors.ts'),
    output: path.resolve(PROJECT_ROOT, 'packages/docs/develop/error-handling.md'),
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--help' || arg === '-h') {
      console.log('Error Codes Documentation Generator\n');
      process.exit(0);
    }
  }

  return config;
};

const log = (msg, indent = 0) => console.log('  '.repeat(indent) + msg);

const parseErrors = (filePath) => {
  const content = fs.readFileSync(filePath, 'utf-8');
  const errors = [];

  // Extract error class definitions
  const classRegex = /export class (\w+Error) extends ApiError \{[\s\S]*?constructor\(([\s\S]*?)\) \{[\s\S]*?super\(([\s\S]*?)\);/g;
  let match;

  while ((match = classRegex.exec(content)) !== null) {
    const [, className, params, superCall] = match;

    // Parse super() arguments
    const superArgs = superCall.split(',').map(s => s.trim());
    const defaultMessage = superArgs[0]?.replace(/['"]/g, '') || 'Error';
    const statusCode = parseInt(superArgs[1]) || 500;
    const errorCode = superArgs[2]?.replace(/['"]/g, '') || 'ERROR';

    // Extract JSDoc comment
    const classStart = content.lastIndexOf('/**', match.index);
    const classEnd = content.indexOf('*/', classStart);
    const jsdoc = content.substring(classStart, classEnd + 2);
    const descMatch = jsdoc.match(/\*\s*(\d+\s*-\s*.+)/);
    const description = descMatch ? descMatch[1].trim() : '';

    errors.push({
      className,
      statusCode,
      errorCode,
      defaultMessage,
      description,
    });
  }

  return errors.sort((a, b) => a.statusCode - b.statusCode);
};

const generateMarkdown = (errors) => {
  let md = `## Error Code Reference

Complete reference of all API error codes.

### HTTP Status Codes

`;

  errors.forEach(err => {
    md += `#### <span class="status-${err.statusCode}">${err.statusCode}</span> ${err.description}\n\n`;
    md += `**Error Code:** \`${err.errorCode}\`\n\n`;
    md += `**Class:** \`${err.className}\`\n\n`;
    md += `**Default Message:** "${err.defaultMessage}"\n\n`;
    md += `**Example Response:**\n\`\`\`json\n{\n  "code": "${err.errorCode}",\n  "message": "${err.defaultMessage}"\n}\n\`\`\`\n\n`;
    md += `---\n\n`;
  });

  md += `### Quick Reference\n\n`;
  md += `| Status | Code | Description |\n`;
  md += `|--------|------|-------------|\n`;
  errors.forEach(err => {
    md += `| <span class="status-${err.statusCode}">${err.statusCode}</span> | \`${err.errorCode}\` | ${err.description} |\n`;
  });

  md += `\n---\n\n`;

  // Add CSS styling
  md += `<style>
.status-400, .status-402, .status-409 { color: #f59e0b; font-weight: 600; }
.status-401, .status-403 { color: #ef4444; font-weight: 600; }
.status-404 { color: #6366f1; font-weight: 600; }
.status-429 { color: #ec4899; font-weight: 600; }
.status-500, .status-503 { color: #dc2626; font-weight: 600; }

html.dark .status-400, html.dark .status-402, html.dark .status-409 { color: #fbbf24; }
html.dark .status-401, html.dark .status-403 { color: #f87171; }
html.dark .status-404 { color: #818cf8; }
html.dark .status-429 { color: #f472b6; }
html.dark .status-500, html.dark .status-503 { color: #f87171; }
</style>

:::info Error Codes
**${errors.length} error types** defined

Auto-generated from [\`api/src/lib/errors.ts\`](https://github.com/Lissy93/pixelflare/blob/main/packages/api/src/lib/errors.ts). Run \`pnpm docs:gen\` to update.
:::
`;

  return md;
};

const injectIntoTemplate = (templatePath, generatedContent) => {
  const template = fs.readFileSync(templatePath, 'utf-8');
  const beginMarker = '<!-- START_error-code-listing -->';
  const endMarker = '<!-- END_error-code-listing -->';

  const beginIndex = template.indexOf(beginMarker);
  const endIndex = template.indexOf(endMarker);

  if (beginIndex === -1 || endIndex === -1) {
    throw new Error('Error code listing markers not found in template file');
  }

  const before = template.substring(0, beginIndex + beginMarker.length);
  const after = template.substring(endIndex);

  return `${before}\n${generatedContent}${after}`;
};

const main = () => {
  const config = parseArgs();
  log('Generating error codes documentation...');
  log(`Input: ${config.input}`, 1);

  try {
    if (!fs.existsSync(config.input)) {
      throw new Error(`Errors file not found: ${config.input}`);
    }

    const errors = parseErrors(config.input);

    const outputDir = path.dirname(config.output);
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    const generatedContent = generateMarkdown(errors);
    const finalContent = injectIntoTemplate(config.output, generatedContent);
    fs.writeFileSync(config.output, finalContent, 'utf-8');

    log('✓ Documentation generated successfully');
    log(`Output: ${config.output}`, 1);
    log(`Error types: ${errors.length}`, 1);
    log(`Lines: ${finalContent.split('\n').length}`, 1);
  } catch (error) {
    log('✗ Error: ' + error.message);
    process.exit(1);
  }
};

main();
