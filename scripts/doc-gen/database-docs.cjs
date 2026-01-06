#!/usr/bin/env node
/**
 * Database Schema Docs Generator
 * > Generates database schema documentation with ERD and migration history.
 * Inputs: packages/database/schema.ts, packages/database/migrations/*.sql
 * Outputs: packages/docs/deploy/reference/database.md
 */

const fs = require('fs');
const path = require('path');

const SCRIPT_DIR = __dirname;
const PROJECT_ROOT = path.resolve(SCRIPT_DIR, '../..');

const parseArgs = () => {
  const args = process.argv.slice(2);
  const config = {
    input: path.resolve(PROJECT_ROOT, 'packages/database/schema.ts'),
    output: path.resolve(PROJECT_ROOT, 'packages/docs/deploy/reference/database.md'),
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--help' || arg === '-h') {
      console.log(`
Database Schema Documentation Generator

Usage: node database-docs.cjs [options]

Options:
  -i, --input <path>   Path to schema.ts file (default: packages/database/schema.ts)
  -o, --output <path>  Path to output markdown file (default: packages/docs/deploy/reference/database.md)
  -h, --help           Show this help message
`);
      process.exit(0);
    }
    if ((arg === '--input' || arg === '-i') && args[i + 1]) {
      config.input = path.resolve(process.cwd(), args[++i]);
    }
    if ((arg === '--output' || arg === '-o') && args[i + 1]) {
      config.output = path.resolve(process.cwd(), args[++i]);
    }
  }

  return config;
};

const log = (msg, indent = 0) => console.log('  '.repeat(indent) + msg);

// Parse Drizzle schema file
const parseSchema = (filePath) => {
  const content = fs.readFileSync(filePath, 'utf-8');
  const tables = [];

  // Regex to match table definitions
  const tableRegex = /export const (\w+) = sqliteTable\(\s*['"](\w+)['"]/g;
  let match;

  while ((match = tableRegex.exec(content)) !== null) {
    const [, varName, tableName] = match;

    // Extract table section
    const tableStart = content.indexOf(match[0]);
    const tableEnd = content.indexOf('\n);', tableStart) + 3;
    const tableContent = content.substring(tableStart, tableEnd);

    // Extract columns with comments
    const columns = [];
    const columnRegex = /(\w+):\s*(text|integer|real)\(['"](\w+)['"]\)([^,\n}]*)/g;
    let colMatch;

    while ((colMatch = columnRegex.exec(tableContent)) !== null) {
      const [fullMatch, fieldName, type, columnName, modifiers] = colMatch;

      // Extract comment on the same line (after //)
      const lineEnd = tableContent.indexOf('\n', colMatch.index);
      const lineContent = tableContent.substring(colMatch.index, lineEnd);
      const commentMatch = lineContent.match(/\/\/\s*(.+)$/);
      const comment = commentMatch ? commentMatch[1].trim() : '';

      const column = {
        field: fieldName,
        name: columnName,
        type: type,
        primaryKey: modifiers.includes('.primaryKey()'),
        notNull: modifiers.includes('.notNull()'),
        unique: modifiers.includes('.unique()'),
        defaultValue: extractDefault(modifiers),
        mode: extractMode(modifiers),
        comment: comment,
      };

      // Check for foreign key
      const fkMatch = modifiers.match(/references\(\(\)\s*=>\s*(\w+)\.(\w+)/);
      if (fkMatch) {
        column.foreignKey = {
          table: fkMatch[1],
          column: fkMatch[2],
        };
      }

      columns.push(column);
    }

    // Extract indexes
    const indexes = [];
    const indexRegex = /(\w+):\s*(index|uniqueIndex|primaryKey)\(['"]([^'"]+)['"]\)\.on\(([^)]+)\)/g;
    let idxMatch;

    while ((idxMatch = indexRegex.exec(tableContent)) !== null) {
      const [, indexName, indexType, fullIndexName, columns] = idxMatch;
      indexes.push({
        name: indexName,
        fullName: fullIndexName,
        type: indexType,
        columns: columns.match(/table\.(\w+)/g)?.map(c => c.replace('table.', '')) || [],
      });
    }

    tables.push({
      varName,
      tableName,
      columns,
      indexes,
    });
  }

  return tables;
};

const extractDefault = (modifiers) => {
  const match = modifiers.match(/\.default\(([^)]+)\)/);
  if (!match) return null;
  return match[1].replace(/['"]/g, '');
};

const extractMode = (modifiers) => {
  const match = modifiers.match(/mode:\s*['"]([^'"]+)['"]/);
  if (!match) return null;
  return match[1];
};

// Generate Mermaid ERD
const generateMermaidERD = (tables) => {
  const relationships = [];
  const tableDefinitions = [];

  tables.forEach(table => {
    // Build table definition
    const fields = table.columns.map(col => {
      let fieldLine = `        ${col.type} ${col.name}`;
      if (col.primaryKey) fieldLine += ' PK';
      if (col.foreignKey) fieldLine += ' FK';
      if (col.unique && !col.primaryKey) fieldLine += ' UK';
      return fieldLine;
    });

    tableDefinitions.push(`    ${table.tableName} {\n${fields.join('\n')}\n    }`);

    // Extract relationships
    table.columns.forEach(col => {
      if (col.foreignKey) {
        const refTable = tables.find(t => t.varName === col.foreignKey.table);
        if (refTable) {
          relationships.push(`    ${refTable.tableName} ||--o{ ${table.tableName} : has`);
        }
      }
    });
  });

  // Deduplicate relationships
  const uniqueRelationships = [...new Set(relationships)];

  return `\`\`\`mermaid
erDiagram
${uniqueRelationships.join('\n')}

${tableDefinitions.join('\n\n')}
\`\`\``;
};

// Generate table documentation
const generateTableDocs = (table) => {
  const columns = table.columns.map(col => {
    const constraints = [];
    if (col.primaryKey) constraints.push('**PK**');
    if (col.foreignKey) constraints.push(`**FK** → \`${col.foreignKey.table}.${col.foreignKey.column}\``);
    if (col.unique && !col.primaryKey) constraints.push('**UNIQUE**');
    if (col.notNull) constraints.push('**NOT NULL**');
    if (col.defaultValue) constraints.push(`**DEFAULT:** \`${col.defaultValue}\``);

    const typeInfo = col.mode ? `\`${col.type}\` (${col.mode})` : `\`${col.type}\``;
    const constraintInfo = constraints.length > 0 ? ` - ${constraints.join(', ')}` : '';
    const commentInfo = col.comment ? `<br/>*${col.comment}*` : '';

    return `| \`${col.name}\` | ${typeInfo}${constraintInfo}${commentInfo} |`;
  }).join('\n');

  const indexInfo = table.indexes.length > 0
    ? `\n\n**Indexes:**\n${table.indexes.map(idx =>
        `- \`${idx.fullName}\` (${idx.type}) on ${idx.columns.map(c => `\`${c}\``).join(', ')}`
      ).join('\n')}`
    : '';

  return `### ${table.tableName}

| Column | Type & Constraints |
|--------|-------------------|
${columns}${indexInfo}
`;
};

// Generate statistics
const generateStats = (tables) => {
  const totalColumns = tables.reduce((sum, t) => sum + t.columns.length, 0);
  const totalIndexes = tables.reduce((sum, t) => sum + t.indexes.length, 0);
  const totalForeignKeys = tables.reduce((sum, t) =>
    sum + t.columns.filter(c => c.foreignKey).length, 0);

  return `:::info Schema Statistics
**${tables.length} tables** · **${totalColumns} columns** · **${totalIndexes} indexes** · **${totalForeignKeys} foreign keys**
:::`;
};

// Parse migrations
const parseMigrations = (migrationsDir) => {
  const migrations = [];
  if (!fs.existsSync(migrationsDir)) return migrations;

  const files = fs.readdirSync(migrationsDir).filter(f => f.endsWith('.sql')).sort();
  files.forEach(file => {
    const filePath = path.join(migrationsDir, file);
    const content = fs.readFileSync(filePath, 'utf-8');
    const match = file.match(/(\d{4})_(.+)\.sql$/);
    const number = match ? match[1] : '0000';
    const commentMatch = content.match(/^--\s*(.+)$/m);
    const description = commentMatch ? commentMatch[1].trim() : '';
    migrations.push({ number, file, description, lines: content.split('\n').length });
  });
  return migrations;
};

// Generate markdown
const generateMarkdown = (tables, migrations) => {
  const header = `---
title: Database Schema Reference
description: Complete reference for D1 database schema, tables, and relationships
priority: 61
mermaid: true
head:
  - - meta
    - name: keywords
      content: database schema, d1 database, sqlite, drizzle orm, schema reference
  - - meta
    - property: og:title
      content: Database Schema Reference - Pixflare Documentation
  - - meta
    - property: og:description
      content: Auto-generated reference for D1 database schema with ERD and table details
---

# Database Schema Reference

The database schema is defined using [Drizzle ORM](https://orm.drizzle.team/) in the [\`database\`](https://github.com/Lissy93/pixelflare/tree/main/packages/database) package.

It's an SQLite database designed for Cloudflare D1, compatible with SQLite for local development.

## Quick Commands

**Apply migrations (remote):**
\`\`\`bash
wrangler d1 migrations apply DB --remote --config packages/api/wrangler.production.toml
\`\`\`

**Apply migrations (local):**
\`\`\`bash
wrangler d1 migrations apply pixflare-db-local --local --config packages/api/wrangler.dev.toml
# or
pnpm migrate:d1:local
\`\`\`

**Visual database explorer:**
\`\`\`bash
cd packages/database && pnpm drizzle-kit studio --config drizzle.local.config.ts
# or
make db-explorer
\`\`\`

## Entity Relationship Diagram

${generateMermaidERD(tables)}

## Table Reference
`;

  const tableDocs = tables.map(generateTableDocs).join('\n---\n\n');

  const migrationsSection = migrations.length > 0 ? `
---

## Migrations Reference

Complete history of D1 database migrations.

### How to Apply Migrations

**Production:**
\`\`\`bash
wrangler d1 migrations apply DB --remote --config packages/api/wrangler.production.toml
# or
pnpm migrate:d1
\`\`\`

**Local:**
\`\`\`bash
wrangler d1 migrations apply pixflare-db-local --local --config packages/api/wrangler.dev.toml
# or
pnpm migrate:d1:local
\`\`\`

### Migration History

| # | Migration | Description | Lines |
|---|-----------|-------------|-------|
${migrations.map(m => `| ${m.number} | [\`${m.file}\`](https://github.com/Lissy93/pixelflare/blob/main/packages/database/migrations/${m.file}) | ${m.description || 'Database migration'} | ${m.lines} |`).join('\n')}

**Latest Migration:** [\`${migrations[migrations.length - 1].file}\`](https://github.com/Lissy93/pixelflare/blob/main/packages/database/migrations/${migrations[migrations.length - 1].file})
` : '';

  const totalColumns = tables.reduce((sum, t) => sum + t.columns.length, 0);
  const totalIndexes = tables.reduce((sum, t) => sum + t.indexes.length, 0);
  const totalForeignKeys = tables.reduce((sum, t) => sum + t.columns.filter(c => c.foreignKey).length, 0);

  const footer = `
---

## Type Exports

Drizzle ORM automatically generates TypeScript types for each table:

\`\`\`typescript
// Select types (for reading from database)
import type { User, Image, Album, Tag } from '@database';

// Insert types (for inserting into database)
import type { NewUser, NewImage, NewAlbum, NewTag } from '@database';
\`\`\`

See [\`database/schema.ts\`](https://github.com/Lissy93/pixelflare/blob/main/packages/database/schema.ts) for all available types.

${migrationsSection}

---

:::info Documentation Statistics
**${tables.length} tables** · **${totalColumns} columns** · **${totalIndexes} indexes** · **${totalForeignKeys} foreign keys** · **${migrations.length} migrations**

Auto-generated from [\`database/schema.ts\`](https://github.com/Lissy93/pixelflare/blob/main/packages/database/schema.ts) and [\`database/migrations/\`](https://github.com/Lissy93/pixelflare/tree/main/packages/database/migrations). Run \`pnpm docs:gen\` to update.

Last updated: ${new Date().toISOString().split('T')[0]}
:::
`;

  return header + '\n' + tableDocs + footer;
};

// Main execution
const main = () => {
  const config = parseArgs();

  log('Generating database schema documentation...');
  log(`Input: ${config.input}`, 1);

  try {
    if (!fs.existsSync(config.input)) {
      throw new Error(`Schema file not found: ${config.input}`);
    }

    const tables = parseSchema(config.input);
    const migrationsDir = path.resolve(PROJECT_ROOT, 'packages/database/migrations');
    const migrations = parseMigrations(migrationsDir);

    const outputDir = path.dirname(config.output);
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    const markdown = generateMarkdown(tables, migrations);
    fs.writeFileSync(config.output, markdown, 'utf-8');

    const totalColumns = tables.reduce((sum, t) => sum + t.columns.length, 0);
    const totalIndexes = tables.reduce((sum, t) => sum + t.indexes.length, 0);

    log('✓ Documentation generated successfully');
    log(`Output: ${config.output}`, 1);
    log(`Tables: ${tables.length}`, 1);
    log(`Columns: ${totalColumns}`, 1);
    log(`Indexes: ${totalIndexes}`, 1);
    log(`Migrations: ${migrations.length}`, 1);
    log(`Lines: ${markdown.split('\n').length}`, 1);
  } catch (error) {
    log('✗ Error: ' + error.message);
    process.exit(1);
  }
};

main();
