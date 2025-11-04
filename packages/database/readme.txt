PixelFlare Database Package
==========================
> pixel-flare → packages → database
> Database schema, migrations, and type definitions



KEY FILES
---------
schema.ts           - Database schema definitions (tables, columns, types)
migrations/         - SQL migration files (numbered sequentially)


CORE SCRIPTS
------------
pnpm migrate:local  - Apply all pending migrations to local dev database
pnpm migrate:remote - Apply migrations to production database
pnpm generate       - Generate new migration from schema changes

TYPICAL WORKFLOW
----------------
1. After pulling new code with migrations:
   cd packages/database
   pnpm migrate:local

2. After modifying schema.ts:
   pnpm generate
   pnpm migrate:local


IMPORTANT NOTES
---------------
- You need to always run migrate:local after pulling new migrations from git
- The local dev database is stored in .wrangler/state/v3/d1/
- Migration files are applied in sequential order (001, 002, 003, etc.)
- Don't edit migration files after they've been committed, create new ones instead

