#!/usr/bin/env node
/**
 * Configuration Constants Docs Generator
 * > Generates documentation for all config constants with types and descriptions.
 * Inputs: packages/config/src (all TypeScript files)
 * Outputs: packages/docs/develop/reference/configuration-constants.md
 */

const fs = require('fs');
const path = require('path');
const prettier = require('prettier');
const ts = require('typescript');
const { leadingDoc, titleCase } = require('./lib/text.cjs');
const { writeDoc } = require('./lib/write-doc.cjs');

const SCRIPT_DIR = __dirname;
const PROJECT_ROOT = path.resolve(SCRIPT_DIR, '../..');

const parseArgs = () => {
  const args = process.argv.slice(2);
  const config = {
    input: path.resolve(PROJECT_ROOT, 'packages/config/src'),
    output: path.resolve(PROJECT_ROOT, 'packages/docs/develop/reference/configuration-constants.md'),
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--help' || arg === '-h') {
      console.log('Configuration Constants Documentation Generator\n');
      process.exit(0);
    }
  }

  return config;
};

const log = (msg, indent = 0) => console.log('  '.repeat(indent) + msg);

// Values longer than this get tucked into a collapsible block
const COLLAPSE_AFTER_LINES = 25;

const printer = ts.createPrinter({ removeComments: true });

// Drops `as const`, `satisfies` and other type-only syntax from a value
const stripTypeSyntax = (context) => {
  const visit = (node) =>
    ts.isAsExpression(node) || ts.isSatisfiesExpression(node)
      ? ts.visitNode(node.expression, visit)
      : ts.visitEachChild(node, visit, context);
  return (node) => ts.visitNode(node, visit);
};

/** Print a value without comments, formatted as Prettier would but with no `;` */
const formatValue = async (node, sourceFile, prettierOptions) => {
  const [value] = ts.transform(node, [stripTypeSyntax]).transformed;
  const code = printer.printNode(ts.EmitHint.Expression, value, sourceFile);
  const options = { ...prettierOptions, parser: 'typescript', printWidth: 80 };
  const formatted = await prettier.format(`export default ${code}`, options);
  return formatted.trim().replace(/^export default /, '').replace(/;$/, '');
};

/** Every exported constant in a config file, with its value and description */
const parseConfigFile = async (filePath, prettierOptions) => {
  const sourceFile = ts.createSourceFile(
    filePath,
    fs.readFileSync(filePath, 'utf-8'),
    ts.ScriptTarget.Latest,
    true
  );
  const constants = [];

  for (const statement of sourceFile.statements) {
    const exported = statement.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword);
    if (!ts.isVariableStatement(statement) || !exported) continue;

    for (const declaration of statement.declarationList.declarations) {
      const init = declaration.initializer;
      if (!init || ts.isArrowFunction(init) || ts.isFunctionExpression(init)) continue;

      constants.push({
        name: declaration.name.getText(sourceFile),
        description: leadingDoc(statement, sourceFile),
        value: await formatValue(init, sourceFile, prettierOptions),
      });
    }
  }

  return constants;
};

const parseAllConfigs = async (configDir, output) => {
  const prettierOptions = await prettier.resolveConfig(output);
  const files = fs.readdirSync(configDir).sort()
    .filter(f => f.endsWith('.ts') && f !== 'index.ts')
    .map(f => path.join(configDir, f));

  const allConstants = [];
  const byCategory = {};

  for (const file of files) {
    const constants = await parseConfigFile(file, prettierOptions);
    const category = path.basename(file, '.ts');

    constants.forEach(c => allConstants.push(c));

    if (constants.length > 0) {
      byCategory[category] = constants;
    }
  }

  return { allConstants, byCategory };
};

const generateMarkdown = (data) => {
  const { allConstants, byCategory } = data;
  const categoryCount = Object.keys(byCategory).length;

  // Prettier would add `;` to bare values in ts blocks, so the body is left unformatted
  let md = `---
title: Configuration Constants
description: Application configuration constants and defaults
priority: 30
---

# Configuration Constants

Centralized configuration constants from the [\`@pixflare/config\`](https://github.com/Lissy93/pixelflare/tree/main/packages/config) package.

:::info Constants Overview
**${allConstants.length} constants** across **${categoryCount} categories**
:::

:::tip Auto-generated
Generated from [\`config/src/\`](https://github.com/Lissy93/pixelflare/tree/main/packages/config/src). Run \`pnpm docs:gen\` to update.
:::

<!-- prettier-ignore-start -->

`;

  // Sort categories alphabetically
  const categories = Object.keys(byCategory).sort();

  categories.forEach(category => {
    const constants = byCategory[category];
    md += `## ${titleCase(category)}\n\n`;
    md += `**Source:** [\`config/src/${category}.ts\`](https://github.com/Lissy93/pixelflare/blob/main/packages/config/src/${category}.ts)\n\n`;

    constants.forEach(c => {
      md += `### \`${c.name}\`\n\n`;
      if (c.description) md += `${c.description}\n\n`;
      const block = `\`\`\`ts\n${c.value}\n\`\`\`\n\n`;
      const long = c.value.split('\n').length > COLLAPSE_AFTER_LINES;
      md += long ? `::: details Show value\n\n${block}:::\n\n` : block;
    });

    md += `---\n\n`;
  });

  md += `**Total Categories:** ${categoryCount}\n`;
  md += `**Total Constants:** ${allConstants.length}\n\n`;
  md += `<!-- prettier-ignore-end -->\n`;

  return md;
};

const main = async () => {
  const config = parseArgs();
  log('Generating configuration constants documentation...');
  log(`Input: ${config.input}`, 1);

  try {
    if (!fs.existsSync(config.input)) {
      throw new Error(`Config directory not found: ${config.input}`);
    }

    const data = await parseAllConfigs(config.input, config.output);

    const markdown = generateMarkdown(data);
    const changed = await writeDoc(config.output, markdown);

    log(changed ? '✓ Documentation updated' : '○ Documentation already up to date');
    log(`Output: ${config.output}`, 1);
    log(`Categories: ${Object.keys(data.byCategory).length}`, 1);
    log(`Constants: ${data.allConstants.length}`, 1);
    log(`Lines: ${markdown.split('\n').length}`, 1);
  } catch (error) {
    log('✗ Error: ' + error.message);
    process.exit(1);
  }
};

main();
