---
title: Disaster Recovery
description: Backup and recovery procedures for all Pixelflare data stores
order: 8
---

# Disaster Recovery

This guide covers how to recover from data loss, corruption, or accidental deletion across all Pixelflare data stores.

## D1 Database

The D1 database stores all metadata including users, images, albums, tags, analytics, API keys, webhooks, and more. Cloudflare provides automatic point-in-time recovery via Time Travel.

**Native protection**: Time Travel keeps 30 days of history (7 days on free plan) with no additional cost.

### Restoring from Time Travel

If you need to roll back the database to a previous state:

1. Check recent activity to identify when the issue occurred:

   ```bash
   wrangler d1 execute pixflare-production-db --remote --command "SELECT created_at, action, resource_type FROM audit_logs ORDER BY created_at DESC LIMIT 20"
   ```

2. Restore to a specific timestamp (last known good state):

   ```bash
   wrangler d1 time-travel restore pixflare-production-db --before-timestamp="2025-01-23T10:30:00Z"
   ```

3. Verify the restoration worked:
   ```bash
   wrangler d1 execute pixflare-production-db --remote --command "SELECT COUNT(*) FROM images"
   ```

Notes:

- The restore operation is destructive and overwrites the database in place
- Wrangler will provide a bookmark so you can undo the restore if needed
- You can use Unix timestamps or RFC3339 format
- Database will be briefly unavailable during restore

### Limitations

Time Travel cannot export databases with FTS5 virtual tables (Pixelflare uses FTS5 for search). If you need to export for migration:

1. Drop the FTS5 table temporarily:

   ```bash
   wrangler d1 execute pixflare-production-db --remote --command "DROP TABLE images_fts"
   ```

2. Export the database:

   ```bash
   wrangler d1 export pixflare-production-db --remote --output=backup.sql
   ```

3. Recreate FTS5 by running the search migration:
   ```bash
   wrangler d1 migrations apply pixflare-production-db --remote
   ```

### Long-term backups

// TODO: Automated nightly SQL exports to R2 for retention beyond 30 days

## R2 Bucket (Image Files)

The R2 bucket stores all original images and generated variants. Cloudflare does not provide native versioning or automated backups for R2.

**Current protection**: User-facing S3 backup feature (see [S3 Backups](/deploy/config/s3-backups))

### User S3 backups

Users can configure their own S3-compatible storage to automatically sync images. If your R2 bucket is lost, users can restore from their individual backups.

Limitations:

- Only covers users who enabled S3 backups
- Images uploaded before backup was enabled won't exist
- Users must restore to their own accounts (not centralized)

### Platform-level R2 backup

// TODO: Configure platform-level backup account that syncs all images to external S3/Backblaze storage for disaster recovery

### Recovering from R2 data loss

// TODO: Document restoration procedure from external backup to R2 bucket

## KV Namespace (Cache and Secrets)

KV stores image metadata cache, encrypted S3 credentials, and Tenant Master Keys (TMKs) for encryption.

**Native protection**: None. Cloudflare does not provide KV backup tools.

### Critical data in KV

- `tmk:*` - Tenant Master Keys for image encryption (critical - cannot decrypt images without these)
- `s3_creds:*` - User S3 backup credentials (encrypted)
- Image metadata cache (can be regenerated, not critical)

### Backing up KV

// TODO: Automated daily export of critical KV keys to R2

### Recovering KV data

// TODO: Document restoration procedure for TMKs and encrypted credentials

## Analytics Engine

Analytics data is written to Cloudflare's Analytics Engine, and the analytics job imports it into `analytics_daily` in D1, then builds the rollup tables and `analytics_monthly` from that.

**Protection**: Covered by D1 Time Travel (see above)

Notes:

- Cloudflare keeps raw Analytics Engine data for three months
- Analytics in D1 can be restored using Time Travel
- After restoring D1 to an earlier point, the analytics job re-imports up to a week of missing days from Analytics Engine by itself, as long as the import is set up

### Re-importing analytics

The analytics job tracks the last day it imported in full, so after a restore it carries on from there, one day per run, as far back as a week. For a longer gap, raise `ANALYTICS_IMPORT_CATCHUP_DAYS` in `packages/config/src/analytics.ts` and redeploy until it's caught up, then set it back. Days older than three months are gone from Analytics Engine, so for those only what was in the restored D1 survives. Storage snapshots only ever live in D1, so they can't be re-imported.

Setups with only realtime writes, and no import, lose any analytics after the restore point.

## Workers AI & Vectorize

AI classification results (labels, captions) are stored in the D1 `image_ai` table. Image embeddings for semantic search are stored in Vectorize.

**Protection for AI classifications**: Covered by D1 Time Travel

**Protection for Vectorize embeddings**: // TODO: Research Vectorize backup capabilities

### Recovering AI data

If AI classifications are lost, they can be regenerated by re-running Workers AI on existing images:

// TODO: Document bulk AI re-classification procedure

If Vectorize embeddings are lost:

// TODO: Document embedding regeneration procedure

## Queues

Cloudflare Queues handle background processing (variant generation, backups, webhooks, custom domains). Queue messages are transient and do not need backup.

**No backup needed**: Messages are processed and removed. Failed messages are retried automatically.

If queues are down or cleared:

- Pending variant generation can be re-triggered manually
- Backup sync will run on next cron (3 AM UTC)
- Webhooks will be skipped (deliveries are not retried after queue loss)

## Infrastructure (Terraform State)

All Cloudflare resources are managed by Terraform. The terraform.tfstate file is critical for disaster recovery.

### Backing up Terraform state

State lives in the private `pixflare-terraform-state` R2 bucket (see [Terraform State](/deploy/automated-deployment#terraform-state)). It holds your generated secrets, including the encryption key, so losing it is far worse than losing a deploy.

So take your own copy after any infrastructure change:

```bash
set -a; source .env; set +a   # from the repo root, loads the state bucket keys
cd terraform
terraform init
terraform state pull > pixelflare-state-backup.tfstate
```

Keep that file somewhere safe and private, never in git.

### Recovering infrastructure

If your Cloudflare account is lost or resources are deleted:

1. Provision new Cloudflare account
2. Update terraform.tfvars with new account ID
3. Run terraform apply to recreate all resources
4. Restore data from backups (see sections above)
5. Update DNS records to point to new Workers

## Recovery Time Objectives (RTO)

Estimated time to restore from various failure scenarios:

- Accidental deletion (within 30 days): 15 minutes (D1 Time Travel)
- Database corruption: 2-4 hours (restore D1, verify, test)
- Complete account loss: 4-8 hours (recreate infrastructure, restore all data stores)
- Migration to new provider: Days to weeks (manual migration)

## Recovery Point Objectives (RPO)

Maximum acceptable data loss for each scenario:

- D1 database: Point-in-time (within 30 days)
- R2 images: Depends on user backup frequency (usually 24 hours)
- KV data: // TODO: Will be 24 hours once automated backups are implemented
- Analytics: traffic for the last week comes back on its own when the import is set up, and up to three months by raising the catch-up window. Otherwise, back to the restore point

## Testing Recovery Procedures

// TODO: Schedule quarterly disaster recovery drills to verify all procedures work
