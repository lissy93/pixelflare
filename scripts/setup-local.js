#!/usr/bin/env node

/**
 * Local Development Setup Script
 * Run with: node scripts/setup-local.js
 */

import { execSync } from 'child_process';
import { existsSync, writeFileSync } from 'fs';
import { join } from 'path';

console.log('🚀 Setting up Pixelflare for local development...\n');

// Check if .dev.vars exists
const devVarsPath = join(process.cwd(), '.dev.vars');
if (!existsSync(devVarsPath)) {
  console.log('📝 Creating .dev.vars file...');
  const devVarsContent = `# Local development secrets
TURNSTILE_SECRET_KEY=1x0000000000000000000000000000000AA
API_HASH_SECRET=local-dev-secret-change-in-production
`;
  writeFileSync(devVarsPath, devVarsContent);
  console.log('✅ Created .dev.vars\n');
} else {
  console.log('✅ .dev.vars already exists\n');
}

// Apply migrations
console.log('🗄️  Applying database migrations...');
try {
  execSync('npx wrangler d1 migrations apply pixflare-db-local --local --config packages/api/wrangler.dev.toml', { stdio: 'inherit' });
  console.log('✅ Migrations applied\n');
} catch (error) {
  console.log('⚠️  Migration failed - database may already be initialized');
  console.log('   If you have issues, try: rm -rf .wrangler/state/ && pnpm setup:local\n');
}

console.log('✅ Local development setup complete!\n');
console.log('📚 Next steps:');
console.log('   1. Run: pnpm dev');
console.log('   2. Open: http://localhost:5173');
console.log('   3. Start building!\n');
console.log('💡 Tip: Check packages/docs/ for detailed documentation\n');
