---
title: Database Schema Reference
description: SQL structure and schema for the D1 database
priority: 61
mermaid: true
head:
  - - meta
    - name: keywords
      content: database schema, d1 database, sqlite, sql reference, migrations, drizzle orm
  - - meta
    - property: og:title
      content: Database Schema Reference - Pixflare Documentation
  - - meta
    - property: og:description
      content: Complete reference for D1 database schema, tables, relationships, and migration instructions
---

# Database Schema Reference

The database, its config and schema all live in the [`database`](https://github.com/Lissy93/pixelflare/tree/main/packages/database) package.

It's an SQL database, designed for Cloudflare D1, and compatible with SQLite for local development.

The user nor developer never interacts with the database directly, as all operations are handled via the API Worker using [D1 bindings](https://developers.cloudflare.com/workers/runtime-apis/d1/).

## Usage Commands


### Applying Schema Changes

After making changes to the schema, run the following commands to apply migrations. Append the `--local` flag to apply to your local development database.

```bash
wrangler d1 migrations apply DB --remote --config packages/api/wrangler.production.toml
```

### Using Visual Explorer

We have a database UI, which you can use to visually explore the data, schema and run queries. This is powered by Drizzle Kit Studio.


```bash
cd packages/database && pnpm drizzle-kit studio --config drizzle.local.config.ts
```

### Executing Queries

During development, you can run ad-hoc queries against your local D1 database using the following command:

```bash
```


## Schema

```mermaid
erDiagram
    users ||--o{ images : owns
    users ||--o{ albums : owns
    users ||--o{ tags : owns
    users ||--o{ api_keys : manages
    users ||--o{ audit_logs : generates
    users ||--o| custom_domains : configures
    users ||--o{ favourites : favorites
    users ||--o| user_settings : has
    users ||--o| user_backup_configs : configures
    users ||--o{ crypto_events : logs
    users ||--o{ analytics_daily : tracked
    users ||--o{ analytics_monthly : tracked

    albums ||--o{ images : contains

    images ||--o| image_ai : has
    images ||--o{ image_tags : tagged_with
    images ||--o{ favourites : favorited_by
    images ||--o{ image_aliases : aliased_as
    images ||--o{ crypto_events : encrypted

    tags ||--o{ image_tags : applied_to

    authjs_users ||--o{ authjs_accounts : has
    authjs_users ||--o{ authjs_sessions : has

    users {
        text owner PK
        text cf_sub UK
        text authjs_user_id UK
        text display_name
        text name
        text email
        text profile_picture
        text bio
        text website
        text github
        text plan_tier
        text stripe_customer_id
        text stripe_subscription_id
        text subscription_status
        text subscription_current_period_end
        int tmk_version
        text tmk_kv_key
        text created_at
        text updated_at
    }

    images {
        text id PK
        text owner FK
        text filename
        text album_slug FK
        int width
        int height
        int size_bytes
        text content_type
        text alt
        int is_private
        text permission
        int strip_metadata
        int uploaded
        text variants_ready
        text deleted_at
        int is_encrypted
        int key_version
        text backup_status
        text backup_synced_at
        text backup_s3_key
        text backup_error
        text created_at
        text updated_at
        text last_accessed_at
    }

    albums {
        text owner PK "FK"
        text album_slug PK
        text title
        text description
        text permission
        text created_at
        text updated_at
    }

    tags {
        text owner PK "FK"
        text tag_slug PK
        text description
        text color
        text created_at
        text updated_at
    }

    image_tags {
        text image_id PK "FK"
        text tag_slug PK "FK"
        text owner FK
    }

    favourites {
        text owner PK "FK"
        text image_id PK "FK"
        text created_at
    }

    image_ai {
        text owner FK
        text image_id PK "FK"
        text labels_json
        text label_scores_json
        text caption
        text colors_json
        real nsfw_score
        int nsfw_flagged
        text model_version
        int processing_time_ms
        text analyzed_at
    }

    image_aliases {
        text alias_owner PK
        text alias_album_slug PK
        text alias_filename PK
        text image_id FK
        text created_at
    }

    api_keys {
        text key_id PK
        text owner FK
        text name
        text key_hash
        text scopes
        text allowed_ips
        text expires_at
        text created_at
        text revoked_at
        text last_used_at
    }

    audit_logs {
        text id PK
        text owner FK
        text action
        text resource_type
        text resource_id
        text status
        int affected_count
        text metadata
        text created_at
    }

    custom_domains {
        text id PK
        text owner UK "FK"
        text hostname UK
        text status
        text cf_id
        text verification_method
        text cname_target
        text txt_name
        text txt_value
        text last_error
        text created_at
        text updated_at
    }

    user_settings {
        text owner PK "FK"
        text theme
        text language
        text accessibility_settings
        text upload_defaults
        text saved_custom_variants
        text created_at
        text updated_at
    }

    user_backup_configs {
        text owner PK "FK"
        int enabled
        text s3_endpoint
        text s3_region
        text s3_bucket
        text s3_path_prefix
        text s3_access_key_id_hash
        text last_tested_at
        text test_status
        text last_sync_at
        text created_at
        text updated_at
    }

    crypto_events {
        text id PK
        text owner FK
        text image_id FK
        text type
        text detail
        text created_at
    }

    analytics_daily {
        text owner PK "FK"
        text date PK
        text image_id PK
        text variant PK
        text country PK
        int requests
        int bandwidth_bytes
    }

    analytics_monthly {
        text owner PK "FK"
        text year_month PK
        int requests
        int bandwidth_bytes
    }

    analytics_meta {
        text key PK
        text value
        text updated_at
    }

    authjs_users {
        text id PK
        text name
        text email UK
        int emailVerified
        text image
    }

    authjs_accounts {
        text userId FK
        text type
        text provider PK
        text providerAccountId PK
        text refresh_token
        text access_token
        int expires_at
        text token_type
        text scope
        text id_token
        text session_state
    }

    authjs_sessions {
        text sessionToken PK
        text userId FK
        int expires
    }

    authjs_verification_tokens {
        text identifier PK
        text token PK
        int expires
    }
```
