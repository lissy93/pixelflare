
Always:
- Ensure code is as short and concise as possible
- Reuse existing components and functions wherever possible
- Any repeated code should be extracted into reusable functions or components

After making changes to the database migrations, run this command to apply: `npx wrangler d1 migrations apply pixflare-db-local --local --config wrangler.dev.toml`
