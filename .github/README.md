
<h1 align="center">Pixelflare</h1>
<p align="center">
  <i>The edge-powered image CDN<br>Fast, free, and fully under your control</i><br>
  🌐 <b><a href="https://pixelflare.cc">pixelflare.cc</a></b>
</p>
<p align="center">
  <a href="https://pixelflare.cc"><img width="128" src="https://pixelflare.cc/alicia/images/cloud.png" /></a>
</p>


## Features

Pixelflare is an open-source, Cloudflare-based image hosting and CDN solution.
Optimized for performance, cost-efficiency and user control.

> Deploy your own Imgur alternative on Cloudflare!

- 🚀 Quick, easy and free to deploy
- 🗂️ Image can be categorized and organised into albums and tags
- 🧠 AI-powered search, image clarification and alt descriptions
- 🎨 Built-in image transformations (on-the-fly resizing, cropping, etc)
- 🔗 Direct CDN URLs for embedding anywhere, in any format, size or variant
- ⚡ Highly performant (served on edge), and cost effective (or free)
- 💾 Automated backups and off-site imports, exports and syncing
- ♾️ Images never expire, get compressed or deleted unless you say so
- 👥 Multi-user support with SSO (via GitHub, Google or any OAuth provider)
- 🔏 Privacy options: EXIF stripping, private albums, per-image controls
- 📊 Stats, like image request counts, top referrers, popular images, cache stats
- 📱 Fast web UI, mobile-first, themeable, fully-internationalized with offline support
- 📡 Use programmatically via REST and GraphQL APIs or client SDKs
- 🛡️ Security controls, bot protection and configurable rate limits
- 🔧 Highly configurable, easily enable or disable just the features you want
- 🏎️ Automated CI/CD deployment via GitHub Actions, Wrangler and Terraform
- 🧪 Fully tested, documented and production ready!


## Motivation

<details>

<summary>Why did I build this? Surely we don't need <i>another</i> CDN?</summary>

> I'm very glad you asked! (warning, mild rant ahead)
>
> I hate hate hate it when I embed an image somewhere (blog post, docs, forum,
> chat, web app), and come back a few months later to find it disappeared.
> I also don't much like paying a lot of money, or settling the the alternatives
> of having my pics taking multiple seconds to load, being compressed to oblivion,
> or blocked in certain regions (I'm looking at you, Imgur - u y no work in UK?).
> 
> It's surprisingly hard to find an actually good image hosting service, which:
> - Doesn't delete or compress your images
> - Is performant and reliable
> - Has a good free tier (or is at least cheap)
> - Gives you full control over your own data
> - And bonus, has a decent web ui or an API
> 
> And yes, I've tried a LOT of options, including:
> - Free image hosts _(e.g. Imgur, ImgBB)_
>   - Awesome, but they compress, and often delete older images. Plus, I hate ads.
> - Premium image hosts _(e.g. Cloudinary, Imgix)_
>   - Great performance, but get's super expensive even at low usage levels
> - Self-hosted solutions _(e.g. Chevereto)_
>   - Really neat, but no edge capabilities. And semi-hard to setup and maintain
> - Consumer cloud storage _(e.g. Google Drive, Dropbox, iCloud)_
>   - Just wasn't built to be a CDN, URLs kept changing/breaking
> - Git-based _(e.g. GitHub)_
>   - Made my repo really large, and there's some hefty rate limits when you try and scale
> - Generic object storage _(e.g. S3, R2)_
>   - Very cheap and reliable, but you need to BYO UI  (and again, no CDN out the box)
> - Decentralized _(e.g. IPFS)_
>   - Might be good one day, but not yet performant or reliable enough for production use
> - Static hosting/CDN platforms _(e.g. Netlify, Vercel)_
>   - Got slapped with a massive bill, [fr](https://x.com/Lissy_Sykes/status/1770421491730976884). Never again.
> - DAM solutions _(e.g. Bynder, Brandfolder, Canto, Canto)_
>   - I used these at work, nearly pulled my eyes out with the pain
> 
> So, here was my goal for Pixelflare:
> - I want to be able to quickly paste images, files or URLs, and have it automatically give me the the embed codes.
> - I need images to be served from the edge, fast, reliably, and cheaply.
> - I want my images to be neatly organised, categorized, and searchable.
> - I don't want any vendor lock-in, so predictable URLs, custom domain support and an easy automated import/export is a must.
> - I also value security and privacy features, so optional at-rest encryption, EXIF-stripping, and per-image access controls are a plus.
> - Oh, and of course - a full REST API and S3-like SDK is a must
> 
> Pixelflare is my attempt at solving the "there's no good CDNs" problem, once and for all.<br>
> ...and, I think I've succeeded!

</details>


---

Pages:

- `/` - Homepage
- `/app` - Your dashboard (behind auth, if enabled)
- `/docs` - Documentation
- `/api` - API
- `/[user]/[album]/[filename]` - Image CDN URLs
- `/[user]/[album]/[filename]/[variant]` - Image CDN URLs with variant


---

## Structure

```
infra/
packages/
  api/                       # Workers runtime (Hono)
  frontend/                  # UI app for Pages (SvelteKit)
  shared/                    # constants, types, utility fns
  migrations/                # D1 schema + drizzle migrations
.github
	README.md									 # You're looking at it ;)
	/workflows/           		 # Actions for deploy + migrate
wrangler.toml                # Config for deployment
```

---

### Tech Stack
We're using SvelteKit, Hono, Drizzle and.... Cloudflare.

> Yes, this app is **_very much_** vendor-locked to Cloudflare.<br>
> I usually avoid this, but in this instance the "expensive" part is the object storage, and I chose Cloudflare because of their low pricing and very generous free tier. And all the other CF services and components used here are basically free and/or easily swappable. That said, we do still have easy import/export and very standard URLs, to migrating to another platform shouldn't be hard.

- Frontend - Cloudflare Pages as a SvelteKit app
- Image storage - Cloudflare R2 object storage
- Image transformations - Cloudflare Images for common operations
- Caching and serving - Cloudflare CDN
- API - Cloudflare Workers running Hono app
- Metadata - Cloudflare D1 accessed via Drizzle ORM
- Authentication - Cloudflare Access Zero Trust with GitHub IdP
- Caching - Cloudflare KV for frequent/recent lookups and rate limit counting
- Analytics - Cloudflare Analytics engine for user-facing image request counts and stats
- Protection -  Cloudflare Turnstile on bulk upload, Cloudflare WAF rules for rate-limiting
- Deployment - Terraform for orchestration, with Wrangler for binding everything together
- Source and CI/CD - GitHub Actions for deploys and migrations

---

## Usage

> [!NOTE]
> The hosted instance has some T&Cs. In summary:
> - We disallow NSFW content
> - We accept take-down requests (for valid reasons)
> - We reserve the right to suspend abusive accounts (we'll warn first)

If that bothers you, just deploy your own instance!

---

## UI Structure

### Public (no auth)
- `/` - Homepage, with links, docs and "Sign in with GitHub" (or "Continue to your dashboard" if logged in) CTA
- `/about` - Static
- `/docs` - API docs explorer, and embeded/fetched markdown docs from repo.
- `/status` - uptime, etc.

### Protected App (behind Cloudflare Access)
> We configure Cloudflare Access to protect  `/app/*` routes, requiring GitHub login. You can customize this to your needs (e.g., allow other IdPs, or use a separate subdomain).

- `/app` - **Dashboard**
  - Recent uploads (limit 20)
  - "New upload" button
  - Quick links to Albums / Tags / Keys
- `/app/upload` - **Upload flow**
  - Calls `POST /v1/images` → signed `upload_url` → PUT binary → poll `GET /v1/images/:id` until `status.uploaded` and variants ready (or show "generating" badges).
- `/app/images` - **All images** (infinite scroll)
  - Client uses `GET /v1/images?limit=...&cursor=...`
  - Optional filters via query params: `?album=...&tag=...`
  - Empty state: "No images yet. Upload your first."
- `/app/images/:id` - **Image detail**
  - Shows metadata, embed codes, variant URLs, rename/move/retag, delete (soft).
  - Same component used by a modal in `/app/images` if you want parity.
- `/app/albums` - **Album list**
  - Uses `GET /v1/albums`
  - Each row: title, description, count, updated_at
  - "New album" (POST)
- `/app/albums/:album` - **Album detail**
  - Cover + description + **grid** (infinite scroll powered by `GET /v1/images?album=...`)
  - Album edit (PATCH), delete policy (warn/confirm)
- `/app/tags` - **Tag list**
  - Uses `GET /v1/tags`
- `/app/tags/:tag` - **Images by tag**
  - Infinite scroll via `GET /v1/images?tag=...`
- `/app/keys` - **API keys**
  - Create (POST `/v1/keys`) → show plaintext once
  - Revoke (DELETE `/v1/keys/:id`)
  - Copy helpers, last-used at a glance (if you store/update it)
- `/app/settings` - **Settings**
  - Account (read-only email from Access claims), owner id
  - (Future) Billing tier, usage, limits, Danger Zone

### Auth-aware homepage (without protecting `/`)
We could probably detect an existing Access session from the homepage by making a background fetch to a protected no-op endpoint and checking for 200 vs 401. That lets us switch the CTA from "Sign in" → "Go to dashboard".

**Worker route (protected):**

```ts
// In your /app worker (Hono)
app.get('/app/_auth-check', c => c.body(null, 204)) // Access protects it; 204 if authed
```

**Homepage script (public):**

```html
<script>
  (async () => {
    try {
      const res = await fetch('/app/_auth-check', { credentials: 'include' })
      if (res.status === 204) {
        // Update button to be "Go to Dashboard"
      }
    } catch (_) { /* ignore */ }
  })()
</script>
```

### Mapping routes → API calls

- **Dashboard `/app`**
  - `GET /v1/images?limit=20` (recent)
- **All images `/app/images`**
  - `GET /v1/images?limit=50&cursor=...`
- **Image detail `/app/images/:id`**
  - `GET /v1/images/:id`
  - Actions: `PATCH /v1/images/:id`, `DELETE /v1/images/:id`, `POST /v1/images/:id/variants`
- **Albums**
  - List: `GET /v1/albums`
  - Detail grid: `GET /v1/images?album=:album&limit=...&cursor=...`
  - Create: `POST /v1/albums`
  - Update: `PATCH /v1/albums/:album`
  - Delete: `DELETE /v1/albums/:album`
- **Tags**
  - List: `GET /v1/tags`
  - Detail grid: `GET /v1/images?tag=:tag&limit=...&cursor=...`
- **Upload `/app/upload`**
  - `POST /v1/images` → signed `upload_url` → PUT → poll `GET /v1/images/:id`
- **Keys `/app/keys`**
  - `POST /v1/keys`
  - `DELETE /v1/keys/:id`
  - (List: you can add `GET /v1/keys` or maintain locally after create)

### UX & DX details that will save you time
- **Cursor pagination**: keep it consistent everywhere (images, album images, tag images). Your infinite scroll just feeds `?cursor=` from the previous response.
- **URL state over UI-only state**: prefer real routes (`/app/images/:id`) over just modals; support opening the modal by pushing that route so hard-refresh works.
- **Slugs & constraints**:
  - `:album` and `:tag` should be **URL-safe slugs** you validate on input (lowercase, `a-z0-9-_/` as needed). Keep max lengths reasonable.
  - Image `:id` page is canonical; filename changes won’t break this route.
- **Empty & loading states** everywhere (first-run delight matters).
- **Access redirects**: if a user hits `/app/albums/my-trip` unauthenticated, Access will return them there post-login-no work needed on your side.
- **Granular protection**: if you ever need a public JSON (e.g., `/pricing.json`), keep it outside `/app/*` or add an Access **bypass** rule just for that path.
- **SEO**: your public homepage/docs can be fully crawled; app content is private (as intended). Public CDN image URLs remain shareable, but **metadata** stays private in D1.


### Minimal navigation (helps contributors)
- **Public navbar**: Home, Docs, About, Sign in
- **App sidebar**: Dashboard, Upload, Images, Albums, Tags, Keys, Settings
- **Breadcrumbs** inside app:
  - Home → Albums → `:album` → `:img-id`
  - Home → Tags → `:tag` → `:img-id`
  - Home → Images → `:id` → `:img-id`


---

## Data Structures

```sql
-- USERS
CREATE TABLE users (
  owner        TEXT PRIMARY KEY,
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
  id               TEXT PRIMARY KEY,     -- 6-char short id
  owner            TEXT NOT NULL,
  filename         TEXT NOT NULL,
  album_slug       TEXT NOT NULL,
  content_type     TEXT,
  size_bytes       INTEGER,
  width            INTEGER,
  height           INTEGER,
  uploaded         INTEGER NOT NULL,     -- 0/1
  variants_ready   TEXT NOT NULL,        -- JSON '["w512","thumb-square"]'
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
  key_hash     TEXT NOT NULL,
  scopes       TEXT NOT NULL,     -- JSON array of scopes
  created_at   TEXT NOT NULL,
  revoked_at   TEXT,
  last_used_at TEXT,
  FOREIGN KEY (owner) REFERENCES users(owner)
);

-- (OPTIONAL) IMAGE_ALIASES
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


---

## API Design

### Auth

All API requests must include:
- Header: `Authorization: Bearer <api_key_or_session_token>`
- Header: `Content-Type: application/json` (for requests with body)

`401` if missing/invalid auth, and all operations are always scoped to the authenticated `owner`


### Resource shape (`ImageResource`)
All responses return either a single `ImageResource` or an array of them.

```json
{
  "id": "9f3c2a",
  "owner": "alice",
  "filename": "beach-sunset.jpg",
  "album": "summer-2025",
  "tags": ["personal","sunset"],

  "urls": {
    "default": "https://cdn.as93.com/alice/summer-2025/beach-sunset",
    "variants": {
      "w128": "https://cdn.as93.com/alice/summer-2025/beach-sunset/w128",
      "w512": "https://cdn.as93.com/alice/summer-2025/beach-sunset/w512",
      "thumb-square": "https://cdn.as93.com/alice/summer-2025/beach-sunset/thumb-square"
    },
    "original": "r2://alice/summer-2025/beach-sunset.jpg"
  },

  "upload": {
    "upload_url": "https://r2.signed-put-url...",
    "expires_at": "2025-10-26T12:00:00Z"
  },

  "info": {
    "content_type": "image/jpeg",
    "size_bytes": 482913,
    "width": 2048,
    "height": 1365
  },

  "status": {
    "uploaded": true,
    "deleted_at": null,
    "variants_ready": ["w128","w512","thumb-square"]
  },

  "created_at": "2025-10-26T11:32:14Z",
  "updated_at": "2025-10-26T11:32:14Z"
}
```

Notes:

- `upload` may be `null` (except immediately after create).
- `status.deleted_at` is non-null after soft delete.
- `variants_ready` is finite, controlled (prevents variant spam).
- All timestamps are ISO 8601 UTC strings.


### 1. Images

#### `GET /v1/images`

List images (paginated / filtered).

- Query params:
  - `limit` (int, optional; default 50, max 100)
  - `cursor` (string, optional; for pagination)
  - `album` (string, optional)
  - `tag` (string, optional)
  - `include_deleted` (bool, optional; default false)
- Response `200`:

  ```json
  {
    "data": [ImageResource, ...],
    "next_cursor": "abc123" // or null
  }
  ```

#### `POST /v1/images` - Create metadata + get signed upload URL.

- Request body:

  ```json
  {
    "filename": "beach-sunset.jpg",
    "album": "summer-2025",
    "tags": ["personal","sunset"]
  }
  ```
- Response `201`: `ImageResource`
  - `upload.upload_url` MUST be present
  - `status.uploaded` MUST be `false`
- Special:
  - Server guarantees `filename` uniqueness per owner (appends `-2`, etc).
  - Server inserts row in DB (D1) and generates short link if you support those.
  - Client must then `PUT` the binary directly to `upload.upload_url`. The API itself never accepts raw file bytes.

#### `GET /v1/images/:id` - Fetch one.

- Response `200`: `ImageResource`
- `404` if not found / soft-deleted (unless `include_deleted=true` was explicitly allowed to this caller).

#### `PATCH /v1/images/:id` - Update metadata

- Request body (all fields optional; any combo allowed):

  ```json
  {
    "filename": "sunset-header.jpg",
    "album": "blog-assets",
    "tags": ["header","sunset","2025"]
  }
  ```
- Response `200`:
  Updated `ImageResource`
- Special:
  - Renaming / moving albums should not break old public URLs. Server may create aliases internally and keep existing URLs valid.
  - Server updates `updated_at`.

#### `DELETE /v1/images/:id` - Soft-delete an image

- Response `200`:
  `ImageResource` with `status.deleted_at` set.
- Special:
  - Binary in R2 is NOT immediately destroyed; background cleanup handles hard delete later.
  - Restoring (future) would just null `deleted_at`.

#### `POST /v1/images/:id/variants` - Request generation of specific variants

- Request body:

  ```json
  { "variants": ["w512","thumb-square"] }
  ```
- Response `202`:
  - Updated `ImageResource` (server may enqueue work; `variants_ready` may or may not include them yet)
- Special:
  - Only allow known variant keys to control cost.
  - Workers/Queues/Images handle resize async.

### 2. Albums

#### `GET /v1/albums` - List albums for the owner

- Response `200`:

  ```json
  {
    "data": [
      {
        "album": "summer-2025",
        "title": "Summer 2025",
        "description": "Trip photos",
        "count": 42,
        "created_at": "2025-06-10T09:10:00Z",
        "updated_at": "2025-06-12T08:11:00Z"
      }
    ]
  }
  ```

#### `POST /v1/albums` - Create an album.

- Request body:

  ```json
  {
    "album": "summer-2025",
    "title": "Summer 2025",
    "description": "Trip photos"
  }
  ```
- Response `201`: same shape as single item in `GET /v1/albums`.

#### `GET /v1/albums/:album` - Album details.

- Response `200`: same shape as album object above + maybe lightweight cover image URL.

#### `PATCH /v1/albums/:album` - Update album metadata

- Request body:

  ```json
  {
    "title": "Summer in Sicily",
    "description": "July trip"
  }
  ```
- Response `200`: updated album object.

#### `DELETE /v1/albums/:album` - Delete album.

- Response `204` (no body) OR `200` with the deleted album object.
- Server must define policy:
  - either require the album to be empty,
  - or move contained images to default album `"images"`.

### 3. Tags

#### `GET /v1/tags` - Return all distinct tags with counts for this owner

- Response `200`:

  ```json
  {
    "data": [
      { "tag": "sunset", "count": 18 },
      { "tag": "header", "count": 4 }
    ]
  }
  ```

(No write endpoints for tags yet - tags are managed through `PATCH /v1/images/:id`.)


### 4. Keys (API tokens)

#### `POST /v1/keys` - Create a new API key (for programmatic access).

- Request body:

  ```json
  {
    "scopes": ["read","write","delete"]
  }
  ```
- Response `201`:

  ```json
  {
    "key": "cf_live_xxxxxx",      // ONLY shown once
    "scopes": ["read","write","delete"],
    "created_at": "2025-10-26T11:33:00Z"
  }
  ```

#### `DELETE /v1/keys/:key_id` - Revoke an API key

- Response `204`

Security notes:
- Key lookup always tied to `owner`.
- Store only hash of key in D1.
- Rate limit key creation and image upload URL minting.
- Optionally require Turnstile / Zero Trust session for destructive ops from browser.


### Operational requirements / best practices

- **Auth**: every request must include `Authorization: Bearer ...`. Browser UI can use a session token instead of a long-lived API key, but same header shape.
- **Pagination**: `GET /v1/images` returns `next_cursor`, clients pass `?cursor=` for the next page. Avoid `page=2` style pagination for performance.
- **Cache control for CDN URLs**: all `urls.*` are immutable, long-cache, edge-cached; API responses themselves are `Cache-Control: private, no-store`.
- **Soft delete first, hard delete async**: protects you from data loss and lets you restore.
- **Immutable public URLs**: changing filename/album should not break old embeds. Server handles aliasing internally.
- **Variant whitelist**: only allow known variants to prevent unbounded resizing cost.
- **Input validation**: enforce max filename length, allowed chars in `album`, `tag`, etc. Reject giant tag arrays or nonsense variant keys early.


---

## Misc


- All images are public by default
- All image formats are accepted. (e.g. JPEG/PNG/WebP/AVIF/GIF/SVG/HEIC). Non-images will be rejected with suitable error
- Max file size is 96mb
- There will be a checkbox enabling the user to strip EXIF/meta data. Otherwise, it will remain
- Keep file extention in cdn request
- We will implement the /search endpoint and functionality later

Frontend things:
- Internationalization - All client-side strings must be extracted ready for internationalization
- SEO - Must be reasonably well search engine optimized
- Performance - frontend must be as performant as possible
- Accessible - Meet at least WCAG AA standard of accessibility
- Modern best practices - follow web/typescript/svelte modern best practices throughout 

Each image will have the following meta data
- Owner (the username of the owner who uploaded it) - Required
- Tags (e.g. logo, screenshot, icon, etc) - Defaults to none / []
- Album (the folder it lives in, e.g. project name) - Defaults to "images"
- Optional description (alt tag)

Images will be publicly available directly from the CDN, at the following URL:
`/{user}/{album}/{filename}/{optional_varient}`

Notes:
- Every image will have a unique 6-digit lowercase alpha-numeric ID, which it can also be accessed from, via a worker
- If filename exists for that user, in that category, we append digits to it while saving, so it will always be unique path. If filename is missing, we generate a short, random, unique name.
- If they don't add an album, then their default album will be called "images"

Examples image request paths:
- `/lissy93/dashy/homepage-screenshot/w1024`
- `/alice/images/my-picture`
- `/7f3l84` (unique ID)


### Image variants

Variants allow a smaller image to be generated, cached and served.
When a user views an image, under embed codes, we'll show the embed codes and variations.

To prevent abuse, we only have a fixed number of variations:
- `w128` - Max width 128px
- `w256` - Max width 256px
- `w512` - Max width 512px
- `w1024` - Max width 1024px
- `w1536` - Max width 1536px
- `w2048` - Max width 2048px
- `thumb` - Crop + resize to 128×128
- `og-image` - 1200×630 (for social card)

- A variant is optional, and by default, none will be applied.
- We don't generate a variant until the first time that it is requested.
- Then cache it indefinitely, at that variants url, so we only need to generate it once
	- E.g. Cache-Control: public, max-age=31536000, immutable

