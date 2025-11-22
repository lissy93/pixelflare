---
title: "0) Product summary"
---

Below is a **complete, implementation-ready specification** for **Pixflare CDN** that Claude Code can build end-to-end. It’s Cloudflare-native, fork-friendly, and fully configurable via env vars and a small config module. Please follow every requirement with an emphasis on **security, performance, maintainability, accessibility, SEO, and modern best practices**.

---

# 0) Product summary

Pixflare CDN is a self-hostable image CDN + library:

* **Public CDN** for immutable image URLs and fixed, cached variants.
* **Authenticated app** to upload, organize (albums/tags), search, and manage images.
* **REST API** for programmatic access (uploads, listing, metadata).
* **One-click deploy**: fork → set secrets/env → run a single GitHub Actions workflow → live.

Primary stack: **Cloudflare Workers (Hono + TS)**, **R2 (originals)**, **Images/Workers image API for variants**, **D1 (metadata via Drizzle)**, **KV (cache + rate limits)**, **Queues (variant jobs)**, **Pages (SvelteKit)**, **Access (GitHub SSO)**, **Turnstile**.

---

# 1) Repository layout (mono-repo)

```
pixflare/
├─ wrangler.toml                  # multi-service config (api, consumer)
├─ packages/
│  ├─ api/                        # Workers runtime (Hono + TS)
│  │  ├─ src/
│  │  │  ├─ index.ts             # main API worker entry
│  │  │  ├─ cdn-router.ts        # public CDN route handler
│  │  │  ├─ auth.ts              # Access JWT + API key middleware
│  │  │  ├─ r2.ts                # signed upload, head/probe utils
│  │  │  ├─ d1.ts                # Drizzle client + queries
│  │  │  ├─ images.ts            # image business logic
│  │  │  ├─ variants.ts          # variant whitelist, helpers
│  │  │  ├─ queue.ts             # enqueue helpers
│  │  │  ├─ rate.ts              # KV rate limiting
│  │  │  ├─ responses.ts         # JSON helpers, error mapping
│  │  │  └─ types.ts             # ImageResource, DTOs
│  │  └─ package.json
│  ├─ consumer/                   # Queue consumer worker
│  │  ├─ src/variant-consumer.ts
│  │  └─ package.json
│  ├─ frontend/                   # SvelteKit (Pages)
│  │  ├─ src/
│  │  │  ├─ routes/              # / , /about , /docs , /app/*
│  │  │  ├─ lib/                 # API client, stores, i18n, a11y utils
│  │  │  └─ app.css              # global styles (prefers-color-scheme)
│  │  ├─ svelte.config.js
│  │  ├─ vite.config.ts
│  │  └─ package.json
│  ├─ shared/                     # constants/types shared by api+frontend
│  │  ├─ src/constants.ts
│  │  ├─ src/urls.ts              # URL builders for CDN/API
│  │  └─ package.json
│  └─ migrations/                 # D1 schema + migrations (Drizzle + SQL)
│     ├─ 001_init.sql
│     ├─ 002_optional_aliases.sql
│     └─ drizzle.config.ts
├─ infra/terraform/               # (optional) Access, DNS, Turnstile, WAF
│  └─ *.tf
├─ .github/workflows/deploy-all.yml
├─ package.json                   # workspaces
├─ pnpm-workspace.yaml
├─ README.md
├─ INSTALL.md                     # env list + first deploy
├─ API.md                         # REST API spec
└─ CONTRIBUTING.md
```

**Workspaces**: use `pnpm` or `npm` workspaces.

---

# 2) Configuration & env (fork-friendly)

All configurable via **env vars** (GitHub secrets + Wrangler secrets) and a tiny `packages/shared/src/constants.ts` for safe defaults.

**Required env/secrets** (document in INSTALL.md):

* Cloudflare: `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`, `CF_ZONE_NAME`
* Hosts: `API_HOST` (e.g. `api.as93.com`), `CDN_PUBLIC_HOST` (e.g. `cdn.as93.com`), `APP_HOST` (e.g. `app.as93.com`)
* R2: `R2_BUCKET_NAME`
* D1: `D1_DB_NAME`, `D1_DB_ID`
* KV: `KV_CACHE_ID`
* Queue: `QUEUE_VARIANT_NAME`
* Access (Zero Trust): `CF_ACCESS_AUD`, `CF_ACCESS_CERTS_URL`
* Turnstile: `TURNSTILE_SITE_KEY`, **secret** `TURNSTILE_SECRET_KEY`
* Security secret: **secret** `API_HASH_SECRET` (for API key hashing/salts)
* App config: `ALLOWED_VARIANTS` (JSON), `DEFAULT_VARIANT`, `MAX_UPLOAD_BYTES`

**constants.ts defaults** (override with env):

```ts
export const VARIANT_PRESETS = [
  "w128","w256","w512","w1024","w1536","w2048","thumb","og-image"
] as const;
export const DEFAULT_VARIANT = "w1024";
export const MAX_FILENAME_LEN = 128;
export const MAX_TAGS_PER_IMAGE = 20;
export const MAX_UPLOAD_BYTES = 100_000_000; // 100MB
```

---

# 3) Cloudflare resources (Wrangler + optional Terraform)

* **Wrangler** (wrangler.toml)
  Services:

  * `pixflare-api` (main Worker): routes at `https://API_HOST/*` and a protected `/_auth-check`
  * `pixflare-variant-consumer` (Queue consumer Worker)
    Bindings:
  * R2 `R2_BUCKET`
  * D1 `DB`
  * KV `KV_CACHE`
  * Queues `VARIANT_QUEUE` (producer/consumer)
    Vars:
  * `CDN_PUBLIC_HOST`, `ALLOWED_VARIANTS`, `DEFAULT_VARIANT`, Access & Turnstile envs

* **Terraform** (optional but recommended IaC)

  * DNS records: `api`, `cdn`, `app`
  * Access app + GitHub policy (`CF_ACCESS_AUD`)
  * Turnstile widget (outputs site + secret)
  * WAF rules/rate limits (optional)
  * Pages project (optional)

**Goal**: one GitHub workflow can run Terraform (if present), then Wrangler deploy/migrate, then Pages deploy.

---

# 4) Data model (D1)

```sql
-- USERS
CREATE TABLE users (
  owner        TEXT PRIMARY KEY, -- stable owner slug (lowercase a-z0-9-)
  display_name TEXT,
  email        TEXT,
  created_at   TEXT NOT NULL,
  updated_at   TEXT NOT NULL
);

-- ALBUMS
CREATE TABLE albums (
  owner        TEXT NOT NULL,
  album_slug   TEXT NOT NULL,
  title        TEXT NOT NULL,
  description  TEXT,
  created_at   TEXT NOT NULL,
  updated_at   TEXT NOT NULL,
  PRIMARY KEY (owner, album_slug),
  FOREIGN KEY (owner) REFERENCES users(owner)
);

-- IMAGES
CREATE TABLE images (
  id               TEXT PRIMARY KEY,     -- 6-char short id (lowercase a-z0-9)
  owner            TEXT NOT NULL,
  filename         TEXT NOT NULL,        -- UNIQUE per owner (see index)
  album_slug       TEXT NOT NULL,
  content_type     TEXT,
  size_bytes       INTEGER,
  width            INTEGER,
  height           INTEGER,
  alt              TEXT,                 -- optional description/alt
  is_private       INTEGER NOT NULL DEFAULT 0,
  strip_metadata   INTEGER NOT NULL DEFAULT 0,
  uploaded         INTEGER NOT NULL,     -- 0/1
  variants_ready   TEXT NOT NULL,        -- JSON '["w512","thumb"]'
  deleted_at       TEXT,
  created_at       TEXT NOT NULL,
  updated_at       TEXT NOT NULL,
  last_accessed_at TEXT,
  FOREIGN KEY (owner) REFERENCES users(owner)
);
CREATE UNIQUE INDEX images_owner_filename_unique
  ON images(owner, filename);

-- IMAGE_TAGS
CREATE TABLE image_tags (
  image_id    TEXT NOT NULL,
  owner       TEXT NOT NULL,
  tag_slug    TEXT NOT NULL,
  PRIMARY KEY (image_id, tag_slug),
  FOREIGN KEY (image_id) REFERENCES images(id),
  FOREIGN KEY (owner) REFERENCES users(owner)
);
CREATE INDEX image_tags_owner_tag_slug_idx
  ON image_tags(owner, tag_slug);

-- API_KEYS
CREATE TABLE api_keys (
  key_id       TEXT PRIMARY KEY,
  owner        TEXT NOT NULL,
  key_hash     TEXT NOT NULL,     -- salted hash only, never store plaintext
  scopes       TEXT NOT NULL,     -- JSON array ["read","write","delete"]
  created_at   TEXT NOT NULL,
  revoked_at   TEXT,
  last_used_at TEXT,
  FOREIGN KEY (owner) REFERENCES users(owner)
);

-- (OPTIONAL) IMAGE_ALIASES to avoid breaking old URLs on rename/move
CREATE TABLE image_aliases (
  alias_owner       TEXT NOT NULL,
  alias_album_slug  TEXT NOT NULL,
  alias_filename    TEXT NOT NULL,
  image_id          TEXT NOT NULL,
  created_at        TEXT NOT NULL,
  PRIMARY KEY (alias_owner, alias_album_slug, alias_filename),
  FOREIGN KEY (image_id) REFERENCES images(id)
);
```

**Decisions to implement**:

* **Filename uniqueness**: *per owner* (simpler, aligns with index). Document this clearly.
* **Owner slug**: derived once on first login (from GitHub username or a normalized handle) and never changed; used in URLs and DB.

---

# 5) URL design

**CDN (public):**

* `/{owner}/{album}/{filename}` → serves **DEFAULT_VARIANT** (not original).
* `/{owner}/{album}/{filename}/{variant}` → serves that preset.
* `/{shortId}` → **301** to canonical path above.

**API (private, Access/API key):**

* `https://API_HOST/v1/...` (see endpoints below)

Set `Cache-Control: public, max-age=31536000, immutable` for variant responses. CDN URLs are immutable.

---

# 6) Auth

**Dashboard / browser calls**:

* Cloudflare **Access** protecting `/app/*`
* Worker verifies `Cf-Access-Jwt-Assertion` against `CF_ACCESS_CERTS_URL`, `CF_ACCESS_AUD`.
* Extract `owner` slug from claims mapping (first login: create `users` row if missing).

**Programmatic API**:

* **Bearer API keys**:

  * `Authorization: Bearer <api_key>`
  * hash + lookup in `api_keys` scoped to `owner`, `revoked_at IS NULL`.
  * Respect scopes (`read`, `write`, `delete`).

The API should accept **either** Access JWT or API key on each request.

---

# 7) REST API spec (implement in Hono)

**Headers** for requests with body: `Content-Type: application/json`
**Auth**: `Authorization: Bearer <token>` or Access header.

### Health

* `GET /v1/health` → 200 `{status:"ok", time:"...", owner_scope_valid:true}`

### Images

* `GET /v1/images?limit=50&cursor=...&album=...&tag=...&include_deleted=false`
  → 200 `{ data: ImageResource[], next_cursor: "..." }`

  * Sorted by `created_at` desc
  * **Always include** `tags` in each `ImageResource`

* `POST /v1/images`
  Body:

  ```json
  {
    "filename": "beach.jpg",
    "album": "images",
    "tags": ["sunset"],
    "strip_metadata": true,
    "alt": "Sunset over sea",
    "turnstile_token": "<from client>"
  }
  ```

  → 201 `ImageResource` with `upload.upload_url` and `status.uploaded=false`

  * Validate Turnstile token
  * Enforce per-owner rate limits via KV (e.g., burst + daily cap)
  * Ensure **owner-unique filename** (auto `-2` suffixes if clash)

* `GET /v1/images/:id` → 200 `ImageResource`

* `PATCH /v1/images/:id`
  Body (any subset):

  ```json
  { "filename":"new.jpg", "album":"blog", "tags":["logo"], "alt":"...", "is_private":0 }
  ```

  → 200 updated `ImageResource`

  * If filename/album changes, consider creating alias in `image_aliases` to preserve old URLs

* `DELETE /v1/images/:id` → 200 `ImageResource` with `status.deleted_at` set (soft delete)

* `POST /v1/images/:id/variants`
  Body: `{ "variants": ["w512","thumb"] }`
  → 202 updated `ImageResource` (may enqueue jobs; not guaranteed ready)

### Albums

* `GET /v1/albums` → 200 `{ data:[ { album, title, description, count, created_at, updated_at } ] }`
* `POST /v1/albums` → 201 album object
* `GET /v1/albums/:album` → 200 album object (+ optional cover url)
* `PATCH /v1/albums/:album` → 200 updated album object
* `DELETE /v1/albums/:album` → `204` or `200` per policy (empty-only or move to default)

### Tags

* `GET /v1/tags` → 200 `{ data:[ { tag:"sunset", count:18 }, ... ] }`

### Keys

* `GET /v1/keys` → 200 list without plaintext
* `POST /v1/keys` Body: `{ "scopes": ["read","write"] }`
  → 201 `{ "key":"<plaintext_once>", "scopes":[...], "created_at":"..." }`
* `DELETE /v1/keys/:key_id` → 204

**ImageResource** (response shape)

```json
{
  "id": "j37bs6",
  "owner": "alice",
  "filename": "beach-sunset.jpg",
  "album": "summer-2025",
  "tags": ["sunset","travel"],
  "urls": {
    "default": "https://CDN_PUBLIC_HOST/alice/summer-2025/beach-sunset",
    "variants": {
      "w128": ".../w128",
      "w512": ".../w512",
      "thumb": ".../thumb"
    },
    "original": "r2://alice/summer-2025/beach-sunset.jpg"
  },
  "upload": { "upload_url":"...", "expires_at":"..." },   // null except on create
  "info": { "content_type":"image/jpeg","size_bytes":482913,"width":2048,"height":1365 },
  "status": { "uploaded":true,"deleted_at":null,"variants_ready":["w128","w512"] },
  "alt": "Sunset over sea",
  "is_private": 0,
  "created_at":"2025-10-26T11:32:14Z",
  "updated_at":"2025-10-26T11:32:14Z"
}
```

---

# 8) CDN worker behavior (`cdn-router.ts`)

* **Routes**:

  * `GET /{owner}/{album}/{filename}` → serve `DEFAULT_VARIANT`
  * `GET /{owner}/{album}/{filename}/{variant}` → if variant in whitelist:

    * If cached at edge: return (immutable cache)
    * Else:

      * If not generated: enqueue generation job, or generate inline if fast
      * Return generated variant, set `Cache-Control: public, max-age=31536000, immutable`
  * `GET /{shortId}` → lookup in D1 → **301** to canonical URL

* **Private images**: if `is_private=1`, require owner auth (Access/API key) or signed one-time URL (future). For v1, default all `is_private=0`.

* **Headers**:

  * Strong ETag, `Cache-Control: immutable`
  * `Content-Type` from object metadata
  * `Content-Disposition: inline`

* **Abuse controls**:

  * Reject unknown variants
  * Rate-limit by IP/owner for variant misses to prevent thundering herd (KV counters)
  * Return 429 for abusers

---

# 9) Variant generation

* **Producer**: API/edge enqueues `{ image_id, owner, variant }` to `VARIANT_QUEUE` when first requested or via `/variants` endpoint.

* **Consumer Worker**:

  * Fetch original from R2 (`owner/album/filename.ext`)
  * Apply transform:

    * Use Cloudflare Images if configured, else Workers image API (document both; default to Workers image API to avoid extra product dependency)
    * `thumb`: crop center 128×128
    * `og-image`: 1200×630 fit/cover
    * `wXXX`: max width, maintain aspect
  * Store generated variant (either back to R2 under `.../__variants/{variant}.ext` or keep ephemeral and rely on edge cache; recommend R2 for warm reuse)
  * Update `images.variants_ready` (JSON set semantics)

* **Idempotency**: if already ready, no-op.

---

# 10) Frontend (SvelteKit on Pages)

**Public**

* `/` marketing + “Sign in with GitHub”
* `/about`, `/docs` (simple markdown)
* Optional `/status`

**Protected (`/app/*`, behind Access)**

* `/app` dashboard (recent uploads, quick links)
* `/app/upload` (Turnstile → `POST /v1/images` → PUT to `upload_url` → poll)
* `/app/images` (infinite scroll with cursor; filters by `album`, `tag`)
* `/app/images/:id` (detail: metadata, embed codes, variant URLs, rename/move/retag, delete)
* `/app/albums`, `/app/albums/:album`
* `/app/tags`, `/app/tags/:tag`
* `/app/keys` (list/create/revoke)
* `/app/settings` (owner, email from Access; export data trigger)

**UI requirements**

* **Responsive**: mobile-first; fluid grid; use CSS container queries if helpful
* **A11y (WCAG AA)**: semantic HTML, aria-labels, focus states, skip links, keyboard nav, color contrast
* **SEO**: meta tags, social cards for public pages, clean URLs
* **i18n-ready**: all strings externalized; basic en.json; use svelte-i18n or equivalent
* **Performance**: prefetch routes, lazy load images, `loading=lazy`, minimal JS; enforce a performance budget (TTFB<200ms edge, LCP<2.5s on mid device)
* **Dark/light**: `prefers-color-scheme`, toggle with localStorage

**Embed codes shown on image detail**

* Markdown: `![alt](https://CDN_PUBLIC_HOST/owner/album/filename/w512)`
* HTML `<img>`
* BBCode (optional)
* Direct link(s) per variant
* Short link (redirect) also displayed

---

# 11) Testing

**Unit (Vitest)**

* Slugify/validation, URL builders, variant whitelist, filename collision, owner mapping, hash utilities.

**Integration (Miniflare / `@cloudflare/vitest-pool-workers`)**

* Spin Worker with mock bindings (in-mem SQLite/KV/R2)
* Test endpoints: `POST/GET/PATCH/DELETE /v1/images`, `/v1/albums`, `/v1/tags`, `/v1/keys`, auth modes.

**Smoke (CI post-deploy)**

* `GET /v1/health` (Access/API key)
* `GET /v1/images` (auth) returns shape OK
* (Optional) `GET /app/_auth-check` expects 204/401

**Manual golden path (pre-v1 tag)**

* Upload → PUT → view CDN variant → delete → verify 404 or soft-deleted state in app

---

# 12) CI/CD (`deploy-all.yml`)

Jobs (single workflow, chained with `needs:`):

1. `test` → run unit + integration
2. `terraform_apply` (optional) → DNS/Access/Turnstile/WAF
3. `migrate_d1` → `wrangler d1 migrations apply`
4. `deploy_workers` → `wrangler deploy`
5. `smoke_api` → curl `/v1/health` + `/v1/images`
6. `deploy_pages` → build + Pages deploy
7. `smoke_app` (optional) → `_auth-check`

Also include a **release** job to tag versions and attach API.md and migration notes.

---

# 13) Security & abuse controls

* **Auth**: Access JWT or API key on every API request; all queries **scoped to owner**.
* **Secrets**: only via Wrangler secrets; never in repo.
* **Rate limits**:

  * KV counters per owner/IP for `POST /v1/images`; deny/429 on spikes
  * WAF rule for obvious abuse on API/CDN subdomains
* **Variants**: strict whitelist; reject arbitrary sizes.
* **Soft delete**: never hard delete immediately; cron job (future) can purge after N days.
* **Headers**:

  * `Cache-Control` only on public CDN responses; API responses `private, no-store`
  * CORS locked down for API (allow `APP_HOST`)
* **Validation**: enforce max lengths, allowed charset for owner/album/filename/tag; reject huge tag arrays; reject non-image MIME (except SVG) with clear error.

---

# 14) Observability & maintenance

* **Structured logs** (JSON): request id, owner, route, latency, variant, result, error codes.
* **Metrics** (KV counters or Analytics Engine if available): uploads, variant generations, CDN hits/misses.
* **Error surfaces**: standardized error body `{ code, message, details? }`, correct HTTP status codes.
* **Backups/export**:

  * D1 export via wrangler (doc command).
  * R2 → scheduled copy to another bucket/provider (cron Worker) – configurable opt-in.
  * `/app/settings` → export manifest: list of CDN paths + signed URLs (time-limited) for archive.

---

# 15) Performance guidelines

* Edge-first fetch; avoid N+1 joins; precompute tag arrays server-side for list endpoints.
* Cursor pagination **only** (created_at desc).
* CDN: immutable caching for variants; prefer R2-backed variants to avoid reprocessing.
* SvelteKit: SSR where it helps TTFB; code-split; image thumbnails; avoid blocking fonts (use `font-display: swap`).

---

# 16) Definition of Done (v1)

* One-click deploy workflow completes from a fresh fork with documented secrets → live API + Pages.
* Upload from UI works end-to-end; embed links function and cache; variants generate on first view.
* Albums/tags fully functional; edit/rename/move emits aliases (or explicitly documented as immutable).
* API keys: create/list/revoke; API auth works for all endpoints.
* Tests: unit + integration green; smoke tests pass in CI.
* Docs: README, INSTALL, API spec, CONTRIBUTING present and accurate.

---

# 17) Open “decide once” items (build to this spec)

* **Filename uniqueness**: **per owner** (already specified). Auto `-2`, `-3` suffix as needed.
* **Owner slug source**: normalized, lowercase GitHub username by default; if collision, suffix with `-2` at onboarding once and persist.
* **Private images**: field exists; default `0` (public). Future support can require signed URLs.
* **Variant storage**: store generated variants back to R2 under `owner/album/filename/__variants/{variant}.ext` for reuse; CDN edge cache still long-lived.

---

Analticys for images:

Love it. Here’s a tight, practical plan to add **per-owner image analytics** that’s cheap, fast, and won’t interfere with normal CDN serving.

---

# Answers

## 1) Data structures

### A) Workers Analytics Engine (primary, per-request sample)

Bind a dataset (e.g. `PIXFLARE_METRICS`) and write one minimal point per request (or sampled, e.g. 1:5):

```ts
// writeDataPoint
{
  // tags / blobs (high-cardinality ok in AE)
  blobs: {
    owner: "alice",            // from URL or auth
    image_id: "j37bs6",
    variant: "w512",           // or "orig"
    country: "GB",             // request.cf.country
    ref: "github.com",         // normalized Referer domain
    cache: "hit" | "miss",
    status: "200" | "404" | ...
  },
  doubles: {
    bytes: 482913,             // Content-Length or computed
    ttfb_ms: 12.3              // optional timing
  },
  indexes: {
    ts: Date.now()             // for time-range queries
  }
}
```

This single dataset powers:

* Overview (reqs/bytes/errors/cache hit) for **today / 7d / 30d**
* Top images (views/bytes)
* Countries bar
* Referrers table
* Errors by path/image

### B) Optional: tiny D1 rollups (fast “lifetime total” & quick dashboards)

If you want **lifetime totals** or instant “top images” without querying AE, keep a compact table:

```sql
CREATE TABLE image_totals (
  owner       TEXT NOT NULL,
  image_id    TEXT NOT NULL,
  views       INTEGER NOT NULL DEFAULT 0,
  bytes       INTEGER NOT NULL DEFAULT 0,
  updated_at  TEXT NOT NULL,
  PRIMARY KEY (owner, image_id)
);
```

Populate via a **nightly cron Worker** that queries AE (last 24h) and `INSERT ... ON CONFLICT DO UPDATE` to add to totals. (No need to store raw events.)

> Accuracy: “good enough”. No long-term raw storage.

---

## 2) Configuration via Terraform / Wrangler

* **Wrangler**: add Analytics Engine dataset binding (auto-creates on first write):

  ```toml
  [services.api.analytics_engine_datasets]
  binding = "PIXFLARE_METRICS"
  dataset = "pixflare_metrics"
  ```

  *(Same binding for the front-door API/CDN worker.)*

* **Terraform**: not required for AE (no resource needed).
  Use TF only if you also want DNS/Access/Turnstile/WAF infra (as you already do).

* **Cron trigger** (if you use rollups): in `wrangler.toml`

  ```toml
  [triggers]
  crons = ["0 2 * * *"]  # nightly UTC
  ```

---

## 3) New services to develop

* **None** beyond your existing API/CDN Worker**.** Just:

  1. **Instrumentation**: write AE datapoint in the CDN handler after you determine owner/image/variant and response (status/bytes/cache).
  2. **(Optional) Rollup Worker**: add a small handler (can live in the same worker) that runs on a cron to aggregate last 24h from AE → `image_totals` in D1.
  3. **Stats API**: a few read-only endpoints that query AE (and D1 totals):

     * `/v1/stats/overview?range=7d`
     * `/v1/stats/top-images?range=30d&limit=50`
     * `/v1/stats/countries?range=7d`
     * `/v1/stats/referrers?range=7d`
     * `/v1/stats/errors?range=7d`

> All queries **must filter by `owner`** extracted from auth and/or route.

---

## 4) Confirmations

**A — Per-user classification**
✅ Easy. You already parse `{owner}` from the URL for CDN requests. Include it as a tag (`owner`) in every datapoint and filter by it in queries.

**B — No impact to normal ops/perf**
✅ Instrumentation is **non-blocking** and cheap. Use:

* fire-and-forget AE writes (don’t await errors; sample if needed),
* guard with a feature flag (env var) so analytics can be disabled instantly,
* never log request bodies.

**C — Cost ballpark**
✅ Very low on Free/Pro for typical indie usage. AE is built for Workers and priced to handle lots of small points; your footprint is light (a few blobs + 2 doubles). For **100k images**, what matters is **requests**, not image count. You can also **sample** (e.g. 1:5) and scale up counts in queries to reduce write volume further.

**D — Plan availability**
✅ Workers Analytics Engine, KV, D1, R2, Queues, Cron Triggers are available on **Free/Pro**. (Logpush/Enterprise-only analytics not required here.)

---

## 5) Summary table (usefulness vs effort)

| Stat                      | Usefulness | Complexity | Overhead | Source                                  |
| ------------------------- | ---------- | ---------- | -------- | --------------------------------------- |
| Requests (by range)       | High       | Low        | Low      | AE count(owner, ts)                     |
| Bytes served              | High       | Low        | Low      | AE sum(bytes)                           |
| Error rate / codes        | High       | Low        | Low      | AE count(status!=200)                   |
| Cache hit ratio           | Med-High   | Low        | Low      | AE count(cache="hit/miss")              |
| Top images (views)        | High       | Low        | Low      | AE group by image_id                    |
| Top images (bandwidth)    | High       | Low        | Low      | AE sum(bytes) by image_id               |
| Countries                 | Med        | Low        | Low      | AE group by country                     |
| Referrers (domain)        | Med        | Low-Med    | Med      | AE group by ref (normalize)             |
| Errors by path/image      | Med-High   | Low        | Low      | AE where status>=400 group by image_id  |
| Lifetime totals per image | Med        | Low-Med    | Very Low | D1 `image_totals` via nightly AE rollup |

---

## 6) Recommendations

* **Instrument AE now**, with the minimal schema above.
* **Do not** store raw logs yourself; **do not** use KV for analytics.
* Add **nightly rollups to D1** only for lifetime totals (views/bytes). Everything else should query AE directly.
* Add an **env-controlled sampling rate** (e.g. `ANALYTICS_SAMPLE=5`) and a global **on/off switch**.
* Normalize referrers to **just the registrable domain** to avoid high cardinality.
* Build the **Stats** page to query your `/v1/stats/*` endpoints (server does the AE queries, not the browser).

---

# Tiny implementation spec (for dev)

1. **Wrangler binding**

   ```toml
   [services.api.analytics_engine_datasets]
   binding = "PIXFLARE_METRICS"
   dataset = "pixflare_metrics"
   [services.api.vars]
   ANALYTICS_ENABLED = "1"
   ANALYTICS_SAMPLE = "1"   # write every request; set to "5" for 1-in-5
   ```

2. **Write datapoint (in CDN handler after response decided)**

   ```ts
   if (env.ANALYTICS_ENABLED === "1" && shouldSample(env.ANALYTICS_SAMPLE)) {
     const ref = normalizeReferrer(req.headers.get("referer"));
     const country = req.cf?.country ?? "ZZ";
     await env.PIXFLARE_METRICS.writeDataPoint({
       blobs: { owner, image_id, variant, country, ref, cache, status: String(status) },
       doubles: { bytes, ttfb_ms },
       indexes: { ts: Date.now() }
     }).catch(() => {});
   }
   ```

3. **Stats API endpoints (Hono)**

   * `GET /v1/stats/overview?range=7d`
     Returns `{requests, bytes, errors, cache_hit_ratio}` for the authenticated owner.

   * `GET /v1/stats/top-images?range=30d&limit=50`
     `{ data: [{image_id, views, bytes, filename, urls...}] }` (join D1 to decorate).

   * `GET /v1/stats/countries?range=7d`
     `{ data: [{country, requests}] }`

   * `GET /v1/stats/referrers?range=7d`
     `{ data: [{ref, requests}] }`

   * `GET /v1/stats/errors?range=7d`
     `{ data: [{image_id, status, count}] }`

   > Implement AE queries with time windows (today/7d/30d) and `owner` filter.

4. **Optional nightly rollup (cron)**

   * Query AE for last 24h per `{owner,image_id}` → increment `image_totals`.
   * Endpoint `/v1/stats/totals` can read from `image_totals` for fast “lifetime totals”.

5. **UI `/app/stats`**

   * Overview tiles, top images table, countries bar, referrers table, errors table.
   * Range selector: today / 7d / 30d.





---

Build to this spec, keep **security (no secret in repo), performance (edge cache, immutable), maintainability (clean modules, types, tests), a11y/SEO/responsiveness** in mind throughout.
