#!/usr/bin/env node
/**
 * Generates project.inlang/settings.json from languages.ts
 * This ensures the ParaglideJS config stays in sync with the language list
 */

import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = join(__dirname, '..');

// Read languages.ts to extract language codes
const languagesPath = join(rootDir, 'src/languages.ts');
const languagesContent = readFileSync(languagesPath, 'utf-8');

// Extract language codes from the LANGUAGES array
const codeMatches = languagesContent.matchAll(/code:\s*['"](\w+)['"]/g);
const codes = [...codeMatches].map((m) => m[1]);

if (codes.length === 0) {
  console.error('No language codes found in languages.ts');
  process.exit(1);
}

console.log(`Found ${codes.length} languages: ${codes.join(', ')}`);

// Generate settings.json
const settings = {
  $schema: 'https://inlang.com/schema/project-settings',
  baseLocale: 'en',
  locales: codes,
  modules: [
    'https://cdn.jsdelivr.net/npm/@inlang/plugin-message-format@4/dist/index.js',
    'https://cdn.jsdelivr.net/npm/@inlang/plugin-m-function-matcher@2/dist/index.js',
  ],
  'plugin.inlang.messageFormat': {
    pathPattern: './messages/{locale}.json',
  },
};

// Ensure project.inlang directory exists
const inlangDir = join(rootDir, 'project.inlang');
if (!existsSync(inlangDir)) {
  mkdirSync(inlangDir, { recursive: true });
}

// Write settings.json
const settingsPath = join(inlangDir, 'settings.json');
writeFileSync(settingsPath, JSON.stringify(settings, null, 2) + '\n');

console.log(`Generated ${settingsPath}`);

// Check for missing message files
const messagesDir = join(rootDir, 'messages');
const missingMessages = [];

for (const code of codes) {
  const messagePath = join(messagesDir, `${code}.json`);
  if (!existsSync(messagePath)) {
    missingMessages.push(code);
  }
}

if (missingMessages.length > 0) {
  console.warn(`\nWarning: Missing message files for: ${missingMessages.join(', ')}`);
  console.warn('Create these files in the messages/ directory');
}
