import type { Config } from 'drizzle-kit';

export default {
  schema: './schema.ts',
  out: './migrations',
  dialect: 'sqlite',
  dbCredentials: {
    // This is a hash of the db filename from packages/api/wrangler.dev.toml
    // u can find it with `ls -la .wrangler/state/v3/d1/miniflare-D1DatabaseObject`
    url: '../../.wrangler/state/v3/d1/miniflare-D1DatabaseObject/2b35d4d42e3c9f6b5ad5b5579a7b1470c66e69f6b33a31e3f5a0095cc6d18656.sqlite',
  },
} satisfies Config;
