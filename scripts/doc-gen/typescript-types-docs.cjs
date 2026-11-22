#!/usr/bin/env node
/**
 * TypeScript Types Docs Generator
 * > Generates documentation for shared TypeScript types, interfaces, and enums.
 * Inputs: packages/shared/src/types/
 * Outputs: packages/docs/develop/reference/typescript-types.md
 */

const fs = require('fs');
const path = require('path');
const ts = require('typescript');
const { leadingDoc } = require('./lib/text.cjs');
const { writeDoc } = require('./lib/write-doc.cjs');

const SCRIPT_DIR = __dirname;
const PROJECT_ROOT = path.resolve(SCRIPT_DIR, '../..');

const parseArgs = () => {
  const args = process.argv.slice(2);
  const config = {
    input: path.resolve(PROJECT_ROOT, 'packages/shared/src/types'),
    output: path.resolve(PROJECT_ROOT, 'packages/docs/develop/reference/typescript-types.md'),
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--help' || arg === '-h') {
      console.log('TypeScript Types Documentation Generator\n');
      process.exit(0);
    }
  }

  return config;
};

const log = (msg, indent = 0) => console.log('  '.repeat(indent) + msg);

// Just the resource and config shapes, not request bodies or queue messages
const DOCUMENTED_INTERFACE = /^\w+(Resource|Config|Options|Info|Status|Env)$/;

const printer = ts.createPrinter({ removeComments: true });

// One-line type for the table, with inline object shapes shortened to `object`
const typeLabel = (node) => {
  if (ts.isTypeLiteralNode(node)) return 'object';
  if (ts.isUnionTypeNode(node)) return node.types.map(typeLabel).join(' | ');
  if (ts.isArrayTypeNode(node)) return `${typeLabel(node.elementType)}[]`;
  return node.getText().replace(/\s+/g, ' ');
};

/** Every documented interface in the types folder, with its fields */
const parseTypes = (dirPath) => {
  const types = [];
  const files = fs.readdirSync(dirPath).sort().filter((f) => f.endsWith('.ts'));

  for (const file of files) {
    const text = fs.readFileSync(path.join(dirPath, file), 'utf-8');
    const sourceFile = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);

    for (const node of sourceFile.statements) {
      if (!ts.isInterfaceDeclaration(node)) continue;
      if (!DOCUMENTED_INTERFACE.test(node.name.text)) continue;

      const fields = node.members.filter(ts.isPropertySignature).map((member) => ({
        name: member.name.getText(sourceFile),
        type: member.type ? typeLabel(member.type) : 'unknown',
        optional: !!member.questionToken,
      }));
      const code = printer.printNode(ts.EmitHint.Unspecified, node, sourceFile);

      types.push({
        name: node.name.text,
        description: leadingDoc(node, sourceFile),
        code: code.replace(/^export /, ''),
        fields,
      });
    }
  }

  return types;
};

const generateMarkdown = (types) => {
  let md = `---
title: TypeScript Types Reference
description: Shared TypeScript type definitions
priority: 32
---

# TypeScript Types Reference

Shared TypeScript interfaces from [\`@pixflare/shared\`](https://github.com/Lissy93/pixelflare/tree/main/packages/shared).

:::info Types Overview
**${types.length} exported interfaces**
:::

:::tip Auto-generated
Generated from [\`shared/src/types\`](https://github.com/Lissy93/pixelflare/blob/main/packages/shared/src/types). Run \`pnpm docs:gen\` to update.
:::

`;

  types.forEach(type => {
    md += `## ${type.name}\n\n`;
    if (type.description) md += `${type.description}\n\n`;
    md += `\`\`\`typescript\n${type.code}\n\`\`\`\n\n`;

    if (type.fields.length > 0) {
      md += `| Field | Type | Required |\n`;
      md += `|-------|------|----------|\n`;
      type.fields.forEach(field => {
        const required = field.optional ? 'No' : 'Yes';
        // Pipes in a union would otherwise end the table cell
        md += `| \`${field.name}\` | \`${field.type.replace(/\|/g, '\\|')}\` | ${required} |\n`;
      });
      md += `\n`;
    }

    md += `---\n\n`;
  });

  md += `**Import from:** \`@pixflare/shared/types\`\n\n`;
  md += `**Source:** [\`shared/src/types\`](https://github.com/Lissy93/pixelflare/blob/main/packages/shared/src/types)`;

  return md;
};

const main = async () => {
  const config = parseArgs();
  log('Generating TypeScript types documentation...');
  log(`Input: ${config.input}`, 1);

  try {
    if (!fs.existsSync(config.input)) {
      throw new Error(`Types directory not found: ${config.input}`);
    }

    const types = parseTypes(config.input);

    const markdown = generateMarkdown(types);
    const changed = await writeDoc(config.output, markdown);

    log(changed ? '✓ Documentation updated' : '○ Documentation already up to date');
    log(`Output: ${config.output}`, 1);
    log(`Types: ${types.length}`, 1);
    log(`Lines: ${markdown.split('\n').length}`, 1);
  } catch (error) {
    log('✗ Error: ' + error.message);
    process.exit(1);
  }
};

main();
