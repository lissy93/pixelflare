---
title: Custom Domains
description: Serve images and public profiles from your own subdomain using Cloudflare for SaaS
mermaid: true
order: 30
---

# Custom Domains

Custom domains let paid users serve their images and public profiles from their own subdomain instead of the default CDN host. So instead of `cdn.pixelflare.cc/alice/vacation/sunset.jpg`, you get `cdn.example.com/vacation/sunset.jpg`. Your profile becomes `cdn.example.com/` instead of `pixelflare.cc/u/alice`.

This is a paid feature (Starter and Pro plans only). It uses Cloudflare for SaaS to handle custom hostnames with automatic SSL certificates. The implementation includes DNS verification, background queue processing, KV caching for routing, and HTML rewriting for profile pages.

## How It Works

Custom domains are built on Cloudflare for SaaS, which lets you add unlimited custom hostnames to your Workers. Each user can configure one subdomain (e.g., `cdn.example.com`). After DNS verification, requests to that subdomain get intercepted by middleware and routed to the correct user's content.

```mermaid
graph TB
    User[User visits cdn.example.com]
    DNS[DNS resolves to Cloudflare]
    Worker[Worker with custom domain middleware]
    KV[KV Cache: hostname -> owner]
    DB[D1 Database: custom_domains table]
    Content[User's images/profile]

    User -->|1. Request| DNS
    DNS -->|2. Routes to| Worker
    Worker -->|3. Check cache| KV
    KV -->|4. Cache miss| DB
    DB -->|5. Return owner| Worker
    Worker -->|6. Serve content| Content
    Content -->|7. Response| User

    style KV fill:#e1f5ff
    style DB fill:#fff4e1
    style Worker fill:#f0e1ff
```

The flow works like this:

1. User configures custom domain via API (`POST /v1/custom-domain`)
2. API creates custom hostname in Cloudflare and stores config in D1
3. User adds DNS records (CNAME + optional TXT) to their domain
4. Background queue polls Cloudflare every 30 seconds to check verification
5. Once verified, hostname-to-owner mapping cached in KV for fast lookups
6. Requests to custom domain intercepted before routing, served from cache

**Key benefit:** No extra infrastructure. Everything runs on existing Workers with Cloudflare handling SSL certificates, DNS verification, and CDN routing.

---

## Database Schema

Custom domains are stored in the `custom_domains` table with a one-to-one relationship to users. Each user gets exactly one custom domain.

**Migration:** [`packages/database/migrations/016_custom_domains.sql`](https://github.com/lissy93/pixelflare/blob/main/packages/database/migrations/016_custom_domains.sql)

```sql
CREATE TABLE custom_domains (
  id                TEXT PRIMARY KEY,      -- UUID
  owner             TEXT NOT NULL UNIQUE,  -- One domain per user
  hostname          TEXT NOT NULL UNIQUE,  -- e.g., cdn.example.com
  status            TEXT NOT NULL,         -- pending/active/blocked/error

  -- Cloudflare details
  cf_id             TEXT,                  -- Cloudflare hostname ID
  verification_method TEXT,                -- txt or http
  cname_target      TEXT,                  -- Where to point CNAME
  txt_name          TEXT,                  -- TXT record name
  txt_value         TEXT,                  -- TXT record value

  last_error        TEXT,                  -- Last error message
  created_at        TEXT NOT NULL,
  updated_at        TEXT NOT NULL,

  FOREIGN KEY (owner) REFERENCES users(owner) ON DELETE CASCADE
);
```

**Status values:**
- `pending` - DNS verification in progress (user needs to add records)
- `active` - Verified and working (SSL cert issued, cached in KV)
- `blocked` - Cloudflare blocked the domain (policy violation)
- `error` - Verification failed (wrong DNS records, expired, etc)

**Indexes:**
- `hostname` - Fast lookup when resolving custom domain requests
- `owner` - Quick retrieval for user's domain settings
- `status` - Filter pending domains for queue processing

The unique constraint on `owner` enforces one domain per user. The unique constraint on `hostname` prevents domain hijacking (two users can't claim the same domain).

---

## API Endpoints

All endpoints are under `/v1/custom-domain` and require authentication with proper scopes.

**Implementation:** [`packages/api/src/routes/api/custom-domain.ts`](https://github.com/lissy93/pixelflare/blob/main/packages/api/src/routes/api/custom-domain.ts)

### GET /v1/custom-domain

Retrieve your custom domain configuration.

**Auth:** Bearer token with `read` scope

**Response (200):**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "hostname": "cdn.example.com",
  "status": "active",
  "verification_method": "txt",
  "cname_target": "fallback.pixelflare.cc",
  "txt_name": "_acme-challenge.cdn.example.com",
  "txt_value": "abc123def456",
  "created_at": "2025-01-15T10:00:00Z",
  "updated_at": "2025-01-15T10:05:00Z"
}
```

**Response (404):** No custom domain configured
**Response (503):** Feature disabled (`ENABLE_CUSTOM_DOMAINS != 'true'`)

### POST /v1/custom-domain

Create or update custom domain. If you already have a domain, this replaces it.

**Auth:** Bearer token with `write` scope

**Request:**
```json
{
  "hostname": "cdn.example.com"
}
```

**Validation rules:**
- Minimum 3 characters, maximum 253 (DNS spec)
- Must be subdomain (no apex domains like `example.com`)
- Max 5 subdomain levels (DoS protection)
- No forbidden subdomains (www, mail, api, admin, etc)
- Hostname must be globally unique

**Response (201/200):**
```json
{
  "id": "550e8400-e29b-41d4-a716-446655440000",
  "hostname": "cdn.example.com",
  "status": "pending",
  "verification_method": "txt",
  "cname_target": "fallback.pixelflare.cc",
  "txt_name": "_acme-challenge.cdn.example.com",
  "txt_value": "abc123def456",
  "created_at": "2025-01-15T10:00:00Z",
  "updated_at": "2025-01-15T10:00:00Z"
}
```

**Errors:**
- `403 Forbidden` - Free plan user (custom domains require Starter or Pro)
- `400 Bad Request` - Invalid hostname format
- `409 Conflict` - Hostname already taken by another user
- `503 Service Unavailable` - Feature disabled or credentials not configured

**Plan enforcement** happens at line 66-73:

```typescript
const userStmt = db.prepare('SELECT plan_tier FROM users WHERE owner = ?');
const user = await userStmt.bind(auth.owner).first();

if (!user || user.plan_tier === 'free') {
  throw new ForbiddenError(
    'Custom domains require a paid plan. Upgrade to Starter or Pro.'
  );
}
```

### DELETE /v1/custom-domain

Remove your custom domain. This deletes the hostname from Cloudflare and invalidates the KV cache.

**Auth:** Bearer token with `delete` scope

**Response (204):** Deleted successfully
**Response (404):** No custom domain configured

### POST /v1/custom-domain/verify

Manually trigger verification check. Useful if DNS propagation is slow or you want immediate status update.

**Auth:** Bearer token with `write` scope

**Response (200):**
```json
{
  "status": "active",
  "message": "Domain is verified and active"
}
```

Returns current status after querying Cloudflare API.

---

## Verification Flow

Domain verification uses a background queue with retry logic. The process can take 1-20 minutes depending on DNS propagation.

```mermaid
sequenceDiagram
    participant User
    participant API
    participant Cloudflare
    participant Queue
    participant KV
    participant DB

    User->>API: POST /v1/custom-domain
    API->>Cloudflare: Create custom hostname
    Cloudflare-->>API: Return verification records
    API->>DB: Store domain (status=pending)
    API->>Queue: Send verification message
    API-->>User: Return DNS records to configure

    Note over User: User adds CNAME + TXT records

    loop Every 30 seconds (max 40 retries)
        Queue->>Cloudflare: Check hostname status
        Cloudflare-->>Queue: Return status
        alt Status is active
            Queue->>DB: Update status to active
            Queue->>KV: Cache hostname -> owner
            Note over Queue: Stop retrying
        else Status is pending
            Queue->>Queue: Re-queue for next check
        else Status is error/blocked
            Queue->>DB: Update status + error message
            Note over Queue: Stop retrying
        end
    end
```

**Queue configuration** ([`packages/config/src/custom-domains.ts`](https://github.com/lissy93/pixelflare/blob/main/packages/config/src/custom-domains.ts)):

```typescript
VERIFICATION_POLL_INTERVAL_MS = 30_000;    // 30 seconds
VERIFICATION_MAX_RETRIES = 40;             // 20 minutes total
VERIFICATION_TIMEOUT_MS = 1_200_000;       // 20 minutes
```

**Queue consumer** ([`packages/api/src/queue/custom-domain-consumer.ts`](https://github.com/lissy93/pixelflare/blob/main/packages/api/src/queue/custom-domain-consumer.ts)):

```typescript
async function processVerificationCheck(message, env) {
  const { owner, hostname, retry_count = 0 } = message;

  // Query Cloudflare for current status
  const result = await updateVerificationStatus(env.DB, env, owner);

  if (result.status === 'active') {
    // Success - cache in KV for fast routing
    await cacheHostnameOwner(env.KV_CACHE, hostname, owner);
    return;
  }

  if (result.status === 'pending' && retry_count < 40) {
    // Re-queue with incremented retry count
    setTimeout(() => {
      env.CUSTOM_DOMAIN_QUEUE.send({
        owner,
        hostname,
        retry_count: retry_count + 1
      });
    }, 30000);
    return;
  }

  // Error or blocked - stop retrying, log failure
}
```

**Cloudflare status mapping** ([`packages/api/src/services/custom-domains/cloudflare-api.ts:204-218`](https://github.com/lissy93/pixelflare/blob/main/packages/api/src/services/custom-domains/cloudflare-api.ts#L204-L218)):

```typescript
function mapCloudflareStatus(cfHostname) {
  // Both hostname and SSL must be active
  if (cfHostname.status === 'active' && cfHostname.ssl?.status === 'active') {
    return { status: 'active' };
  }

  if (cfHostname.status === 'blocked') {
    return { status: 'blocked' };
  }

  if (cfHostname.verification_errors?.length > 0) {
    return { status: 'error', errors: cfHostname.verification_errors };
  }

  return { status: 'pending' };
}
```

**KV caching** ([`packages/api/src/services/custom-domains/verification.ts:99-106`](https://github.com/lissy93/pixelflare/blob/main/packages/api/src/services/custom-domains/verification.ts#L99-L106)):

```typescript
async function cacheHostnameOwner(kv, hostname, owner) {
  const key = `custom_domain:${hostname}`;
  await kv.put(key, owner, {
    expirationTtl: 3600  // 1 hour TTL
  });
}
```

Once cached, custom domain requests resolve in microseconds instead of querying D1.

---

## Request Routing

Custom domain requests are intercepted early in the Worker lifecycle, before any routers run. This is critical for performance and security.

```mermaid
graph TB
    Request[Incoming Request]
    Check{Is custom domain?}
    Default[Default host path]
    Block{Is API route?}
    Resolve[Resolve owner from KV/DB]
    Profile{Profile page?}
    Image{Image request?}
    ProfileHTML[Proxy and rewrite HTML]
    ServeImage[Serve image from R2]
    Router[Continue to routers]

    Request --> Check
    Check -->|No| Router
    Check -->|Yes| Block
    Block -->|/v1, /auth| Return403[403 Forbidden]
    Block -->|Other| Resolve
    Resolve --> Profile
    Resolve --> Image
    Profile -->|/| ProfileHTML
    Image -->|/:id or /:album/:filename| ServeImage

    style Return403 fill:#ffe1e1
    style ProfileHTML fill:#e1f5ff
    style ServeImage fill:#e1ffe1
```

**Middleware** ([`packages/api/src/middleware/custom-domain.ts`](https://github.com/lissy93/pixelflare/blob/main/packages/api/src/middleware/custom-domain.ts)):

```typescript
export async function customDomainMiddleware(c, next) {
  if (c.env.ENABLE_CUSTOM_DOMAINS !== 'true') {
    return next();
  }

  const url = new URL(c.req.url);
  const defaultHosts = [env.CDN_PUBLIC_HOST, env.API_HOST, env.APP_HOST];

  // Skip default hosts
  if (defaultHosts.includes(url.hostname)) {
    return next();
  }

  // Block API routes on custom domains (security)
  const path = c.req.path;
  if (path.startsWith('/v1') || path.startsWith('/auth')) {
    return c.json({
      code: 'FORBIDDEN',
      message: 'API routes are not available on custom domains'
    }, 403);
  }

  // Handle custom domain request
  const response = await handleCustomDomainRequest(c, url.hostname, url.pathname);
  if (response) return response;

  return next();
}
```

**Critical:** This middleware is registered at line 32 in [`packages/api/src/index.ts`](https://github.com/lissy93/pixelflare/blob/main/packages/api/src/index.ts#L32), before all routers:

```typescript
app.use('*', loggingMiddleware);
app.use('*', customDomainMiddleware);  // Must be before routers
```

### Supported URL Patterns

Custom domains support these URL formats:

| Pattern | Example | Description |
|---------|---------|-------------|
| `/` | `cdn.example.com/` | Profile landing page |
| `/u/:owner/*` | `cdn.example.com/u/alice/albums` | Profile sub-pages |
| `/:id` | `cdn.example.com/abc123` | Image by short ID (6 chars) |
| `/:id/:variant` | `cdn.example.com/abc123/w512` | Image with variant |
| `/:album/:filename` | `cdn.example.com/vacation/sunset.jpg` | Image by album/filename |
| `/:album/:filename/:variant` | `cdn.example.com/vacation/sunset.jpg/thumb` | Image with variant |

**Path parsing** ([`packages/api/src/lib/custom-domain-handler.ts:67-131`](https://github.com/lissy93/pixelflare/blob/main/packages/api/src/lib/custom-domain-handler.ts#L67-L131)):

```typescript
export function parseCustomDomainPath(pathname, owner) {
  let parts = pathname.split('/').filter(Boolean);

  // Check for /u/{owner}/* pattern - profile pages
  if (owner && parts.length >= 2 && parts[0] === 'u' && parts[1] === owner) {
    return { type: 'profile-path', profilePath: pathname };
  }

  // Profile landing page
  if (parts.length === 0) {
    return { type: 'profile' };
  }

  // Check for /i/ prefix (short ID format) - strip it first
  if (parts[0] === 'i') {
    parts = parts.slice(1); // Remove 'i' prefix

    // /i/:id
    if (parts.length === 1 && parts[0].length === 6) {
      return { type: 'id', imageId: parts[0] };
    }

    // /i/:id/:variant
    if (parts.length === 2 && parts[0].length === 6) {
      return { type: 'id', imageId: parts[0], variant: parts[1] };
    }

    return { type: 'invalid' };
  }

  // Short ID without /i/ prefix (for custom domains: /:id)
  if (parts.length === 1 && parts[0].length === 6) {
    return { type: 'id', imageId: parts[0] };
  }

  // Short ID with variant (for custom domains: /:id/:variant)
  if (parts.length === 2 && parts[0].length === 6) {
    return { type: 'id', imageId: parts[0], variant: parts[1] };
  }

  // Album + filename
  if (parts.length === 2) {
    return { type: 'album', album: parts[0], filename: parts[1] };
  }

  // Album + filename + variant
  if (parts.length === 3) {
    return { type: 'album', album: parts[0], filename: parts[1], variant: parts[2] };
  }

  return { type: 'invalid' };
}
```

**Note:** Custom domains don't use the `/i/` prefix. On custom domains, short IDs are accessed directly as `/abc123` or `/abc123/w256`.

### Owner Resolution

Resolving the owner for a custom domain happens in two stages: KV cache (fast) and D1 database (slow).

**Fast path** ([`packages/api/src/lib/custom-domain-handler.ts:19-55`](https://github.com/lissy93/pixelflare/blob/main/packages/api/src/lib/custom-domain-handler.ts#L19-L55)):

```typescript
async function resolveCustomDomain(hostname, kv, db, defaultHosts) {
  // Skip if default host
  if (defaultHosts.includes(hostname)) {
    return { isCustomDomain: false };
  }

  // Check KV cache first
  const cachedOwner = await getCachedOwner(kv, hostname);
  if (cachedOwner) {
    return {
      isCustomDomain: true,
      owner: cachedOwner,
      isActive: true
    };
  }

  // Cache miss - query database
  const record = await getCustomDomainByHostname(db, hostname);
  if (!record) {
    return { isCustomDomain: false };
  }

  return {
    isCustomDomain: true,
    owner: record.owner,
    isActive: record.status === 'active'
  };
}
```

**Cache TTL is 1 hour.** This means changes to custom domains (updates, deletions) might take up to an hour to propagate unless cache is manually invalidated.

---

## Profile Page Proxying

When a user visits their custom domain root (`cdn.example.com/`), the Worker fetches their profile from the frontend and rewrites the HTML to work correctly.

```mermaid
sequenceDiagram
    participant User
    participant Worker
    participant Frontend
    participant HTMLRewriter

    User->>Worker: GET cdn.example.com/
    Worker->>Worker: Resolve owner (alice)
    Worker->>Worker: Check profile_visibility
    alt Profile is public
        Worker->>Frontend: GET app.pixelflare.cc/u/alice
        Frontend-->>Worker: HTML response
        Worker->>HTMLRewriter: Transform HTML
        Note over HTMLRewriter: Rewrite /u/alice/ to /
        Note over HTMLRewriter: Point nav links to main domain
        Note over HTMLRewriter: Inject window.__CUSTOM_DOMAIN_USERNAME__
        HTMLRewriter-->>Worker: Rewritten HTML
        Worker-->>User: Serve transformed HTML
    else Profile is private
        Worker-->>User: 302 Redirect to pixelflare.cc
    end
```

**Profile visibility check** ([`packages/api/src/routes/cdn/custom-domains.ts:217-222`](https://github.com/lissy93/pixelflare/blob/main/packages/api/src/routes/cdn/custom-domains.ts#L217-L222)):

```typescript
const profileVisibilityStmt = c.env.DB.prepare(
  'SELECT profile_visibility FROM users WHERE owner = ?'
);
const profileData = await profileVisibilityStmt.bind(owner).first();

if (profileData?.profile_visibility !== 'public') {
  // Redirect to main domain
  return Response.redirect(`https://${env.CDN_PUBLIC_HOST}`, 302);
}
```

The `profile_visibility` column (added in migration 025) controls whether profiles are accessible on custom domains. Default is `'public'`.

### HTML Transformation

Profile HTML gets rewritten using Cloudflare's `HTMLRewriter` API for safe, proper parsing (not regex).

**Implementation** ([`packages/api/src/lib/html-rewriter-handlers.ts`](https://github.com/lissy93/pixelflare/blob/main/packages/api/src/lib/html-rewriter-handlers.ts)):

```typescript
export async function rewriteProfileHtml(htmlResponse, owner, mainDomain) {
  const rewriter = new HTMLRewriter()
    // Rewrite profile links (/u/alice/ -> /)
    .on('a', new RewriteProfileLinksHandler(owner))
    // Point nav links to main domain
    .on('a', new RewriteNavigationLinksHandler(mainDomain))
    // Inject username for frontend
    .on('head', new InjectCustomDomainScriptHandler(owner));

  return rewriter.transform(htmlResponse);
}
```

**RewriteProfileLinksHandler:**

```typescript
export class RewriteProfileLinksHandler {
  constructor(private owner) {}

  element(element) {
    const href = element.getAttribute('href');
    if (!href) return;

    // /u/alice/albums -> /albums
    const profilePrefix = `/u/${this.owner}/`;
    if (href.startsWith(profilePrefix)) {
      const newHref = href.replace(profilePrefix, '/');
      element.setAttribute('href', newHref);
    }

    // /u/alice -> /
    if (href === `/u/${this.owner}`) {
      element.setAttribute('href', '/');
    }
  }
}
```

**RewriteNavigationLinksHandler:**

```typescript
export class RewriteNavigationLinksHandler {
  constructor(private mainDomain) {}

  element(element) {
    const href = element.getAttribute('href');
    if (!href) return;

    // Rewrite main site navigation to absolute URLs
    if (href === '/docs' || href === '/app' || href === '/api') {
      element.setAttribute('href', `https://${this.mainDomain}${href}`);
    }
  }
}
```

**InjectCustomDomainScriptHandler:**

```typescript
export class InjectCustomDomainScriptHandler {
  constructor(private owner) {}

  element(element) {
    // JSON.stringify prevents XSS
    const safeOwner = JSON.stringify(this.owner);
    const scriptContent = `window.__CUSTOM_DOMAIN_USERNAME__ = ${safeOwner};`;
    element.append(`<script>${scriptContent}</script>`, { html: true });
  }
}
```

The frontend reads `window.__CUSTOM_DOMAIN_USERNAME__` to load the correct user's data ([`packages/frontend/src/routes/u/[user]/+page.ts:14`](https://github.com/lissy93/pixelflare/blob/main/packages/frontend/src/routes/u/%5Buser%5D/+page.ts#L14)):

```typescript
const customDomainUsername = typeof window !== 'undefined'
  ? (window as any).__CUSTOM_DOMAIN_USERNAME__
  : undefined;

const username = customDomainUsername || params.user;
```

This lets the same frontend code work for both default URLs (`/u/alice`) and custom domains (`cdn.example.com/`).

---

## Security

Custom domains introduce several attack vectors. The implementation includes multiple layers of protection.

### Plan Enforcement

Only Starter and Pro users can create custom domains. This is enforced at the API level before creating any Cloudflare resources.

**Check happens at** [`packages/api/src/routes/api/custom-domain.ts:66-73`](https://github.com/lissy93/pixelflare/blob/main/packages/api/src/routes/api/custom-domain.ts#L66-L73):

```typescript
const userStmt = db.prepare('SELECT plan_tier FROM users WHERE owner = ?');
const user = await userStmt.bind(auth.owner).first();

if (!user || user.plan_tier === 'free') {
  throw new ForbiddenError(
    'Custom domains require a paid plan. Upgrade to Starter or Pro to use this feature.'
  );
}
```

The billing config ([`packages/config/src/billing.ts:43`](https://github.com/lissy93/pixelflare/blob/main/packages/config/src/billing.ts#L43)) lists custom domains as a paid feature:

```typescript
starter: {
  name: 'Starter',
  price_monthly_usd: 5,
  features: [
    'Custom domains',  // Available
    'Email support'
  ]
},
free: {
  features: [
    '100 images',
    'CDN delivery'
    // No custom domains
  ]
}
```

### SSRF Protection

Profile pages are proxied from `FRONTEND_HOST`. If this env var is compromised or misconfigured, it could enable Server-Side Request Forgery attacks against internal infrastructure.

**Protection** ([`packages/api/src/routes/cdn/custom-domains.ts:42-69`](https://github.com/lissy93/pixelflare/blob/main/packages/api/src/routes/cdn/custom-domains.ts#L42-L69)):

```typescript
function validateFrontendHost(frontendHost) {
  if (!frontendHost) {
    throw new Error('FRONTEND_HOST not configured');
  }

  const hostname = frontendHost
    .replace(/^https?:\/\//, '')
    .split('/')[0]
    .split(':')[0];

  // Block internal/private IPs
  const dangerousPatterns = [
    /^localhost$/i,
    /^127\./,                    // Loopback
    /^10\./,                     // Private Class A
    /^172\.(1[6-9]|2\d|3[01])\./, // Private Class B
    /^192\.168\./,               // Private Class C
    /^169\.254\./,               // Link-local
    /^\[?::1\]?$/,               // IPv6 loopback
    /^\[?fe80:/i,                // IPv6 link-local
    /^\[?fc00:/i                 // IPv6 unique local
  ];

  for (const pattern of dangerousPatterns) {
    if (pattern.test(hostname)) {
      throw new Error('FRONTEND_HOST points to internal/private address');
    }
  }
}
```

This is called before every fetch to `FRONTEND_HOST` (lines 131, 176, 229).

### API Route Blocking

API routes (`/v1/*`) and auth routes (`/auth/*`) are blocked on custom domains to prevent credential leakage.

**Block happens in middleware** ([`packages/api/src/middleware/custom-domain.ts:39-45`](https://github.com/lissy93/pixelflare/blob/main/packages/api/src/middleware/custom-domain.ts#L39-L45)):

```typescript
const path = c.req.path;
if (path.startsWith('/v1') ||
    path.startsWith('/auth') ||
    path === '/_auth-check' ||
    path === '/health') {
  return c.json({
    code: 'FORBIDDEN',
    message: 'API routes are not available on custom domains'
  }, 403);
}
```

This ensures users can't accidentally expose their API tokens or session cookies on custom domains.

### HTML Injection Prevention

Profile HTML rewriting used to be done with regex, which was vulnerable to injection attacks. Now it uses Cloudflare's `HTMLRewriter` for proper parsing.

**Before (vulnerable):**

```typescript
// Regex replacement - can be bypassed
html = html.replace(/\/u\/alice/g, '/');
html = html.replace('</head>', `<script>window.user = "${owner}";</script></head>`);
```

**After (secure):**

```typescript
// HTMLRewriter with JSON encoding
export class InjectCustomDomainScriptHandler {
  element(element) {
    const safeOwner = JSON.stringify(this.owner);  // Prevents XSS
    const scriptContent = `window.__CUSTOM_DOMAIN_USERNAME__ = ${safeOwner};`;
    element.append(`<script>${scriptContent}</script>`, { html: true });
  }
}
```

The `JSON.stringify()` call escapes any special characters that could break out of the JavaScript context.

### DoS Protection

Hostname validation includes multiple checks before running the regex to prevent regex DoS attacks.

**Validation** ([`packages/api/src/services/custom-domains/validation.ts:32-80`](https://github.com/lissy93/pixelflare/blob/main/packages/api/src/services/custom-domains/validation.ts#L32-L80)):

```typescript
const MAX_SUBDOMAIN_DEPTH = 5;

export function validateHostnameFormat(hostname) {
  const normalized = hostname.toLowerCase().trim();

  // Early length check before regex
  if (normalized.length > MAX_HOSTNAME_LENGTH) {
    return { valid: false, error: 'Hostname too long (max 253)' };
  }

  const labels = normalized.split('.');

  // Validate subdomain depth
  if (labels.length > MAX_SUBDOMAIN_DEPTH) {
    return { valid: false, error: 'Too many subdomain levels (max 5)' };
  }

  // Validate each label
  for (const label of labels) {
    if (label.length === 0) {
      return { valid: false, error: 'Invalid format' };
    }
    if (label.length > MAX_LABEL_LENGTH) {
      return { valid: false, error: 'Label too long (max 63)' };
    }
  }

  // Now safe to run regex
  if (!SUBDOMAIN_REGEX.test(normalized)) {
    return { valid: false, error: 'Invalid format' };
  }

  return { valid: true };
}
```

This prevents inputs like `a.b.c.d.e.f.g.h.i.j.example.com` from causing expensive regex backtracking.

### Forbidden Subdomains

Certain subdomains are blocked to prevent conflicts and abuse ([`packages/config/src/custom-domains.ts:28-34`](https://github.com/lissy93/pixelflare/blob/main/packages/config/src/custom-domains.ts#L28-L34)):

```typescript
export const FORBIDDEN_SUBDOMAINS = [
  'www', 'mail', 'smtp', 'pop', 'imap', 'ftp',
  'localhost', 'admin', 'root', 'api', 'cdn',
  'app', 'web', 'static', 'assets', 'img',
  'cloudflare', 'wpad', 'autodiscover'
];
```

The validation checks the first label (subdomain) against this list and rejects matches.

---

## Configuration

Custom domains require several environment variables and infrastructure setup.

### Environment Variables

**Required:**

```bash
# Feature flag (must be 'true' string)
ENABLE_CUSTOM_DOMAINS='true'

# Cloudflare for SaaS credentials
CLOUDFLARE_ZONE_ID='your-zone-id'
CLOUDFLARE_API_TOKEN='your-api-token'

# Fallback origin (where custom domains point)
CUSTOM_DOMAIN_FALLBACK_CNAME='fallback.pixelflare.cc'

# Frontend host for profile proxying
FRONTEND_HOST='app.pixelflare.cc'
```

**API token requirements:**
- Permission: Zone > SSL and Certificates > Edit
- Permission: Zone > Custom Hostnames > Edit
- Zone Resources: Include specific zone

**Optional:**

```bash
# Use different zone for custom hostnames (if needed)
CLOUDFLARE_ZONE_ID_FOR_CUSTOM_DOMAINS='different-zone-id'
```

### Terraform Setup

The Terraform config conditionally creates infrastructure based on `enable_custom_domains` variable.

**Variables** ([`terraform/variables.tf:301-324`](https://github.com/lissy93/pixelflare/blob/main/terraform/variables.tf#L301-L324)):

```hcl
variable "enable_custom_domains" {
  description = "Enable custom domains feature (Cloudflare for SaaS)"
  type        = bool
  default     = false
}

variable "custom_domain_fallback_subdomain" {
  description = "Subdomain for custom domain fallback origin"
  type        = string
  default     = "fallback"
}

variable "cloudflare_api_token_for_custom_domains" {
  description = "API token with SSL/TLS Custom Hostnames edit permissions"
  type        = string
  sensitive   = true
}
```

**DNS record** ([`terraform/main.tf:147-156`](https://github.com/lissy93/pixelflare/blob/main/terraform/main.tf#L147-L156)):

```hcl
additional_records = var.enable_custom_domains ? {
  custom_domain_fallback = {
    name    = var.custom_domain_fallback_subdomain
    type    = "AAAA"
    content = "100::"  # Dummy IPv6 for proxied Workers
    proxied = true
    ttl     = 1
  }
} : {}
```

The `100::` address is from the discard prefix (RFC 6666). It's never actually used because Cloudflare proxies the record through Workers.

**Queue** ([`terraform/modules/storage/main.tf`](https://github.com/lissy93/pixelflare/blob/main/terraform/modules/storage/main.tf)):

```hcl
resource "cloudflare_queue" "custom_domain_queue" {
  count      = var.enable_custom_domains ? 1 : 0
  account_id = var.account_id
  name       = "${var.name_prefix}-custom-domain-queue"
}
```

**Worker bindings** ([`terraform/modules/workers/main.tf`](https://github.com/lissy93/pixelflare/blob/main/terraform/modules/workers/main.tf)):

```hcl
# Feature flag
plain_text_binding {
  name = "ENABLE_CUSTOM_DOMAINS"
  text = tostring(var.enable_custom_domains)
}

# Queue binding
queue {
  binding = "CUSTOM_DOMAIN_QUEUE"
  queue   = "${var.name_prefix}-custom-domain-queue"
}
```

### Wrangler Configuration

Local development requires queue configuration ([`packages/api/wrangler.dev.toml:49-57`](https://github.com/lissy93/pixelflare/blob/main/packages/api/wrangler.dev.toml#L49-L57)):

```toml
[[queues.producers]]
binding = "CUSTOM_DOMAIN_QUEUE"
queue = "pixflare-custom-domain-queue-dev"

[[queues.consumers]]
queue = "pixflare-custom-domain-queue-dev"
max_batch_size = 5
max_batch_timeout = 30
max_retries = 3
```

The commented section shows where to add credentials:

```toml
# CLOUDFLARE_ZONE_ID = "your_zone_id_here"
# CLOUDFLARE_API_TOKEN = "your_api_token_here"
# CUSTOM_DOMAIN_FALLBACK_CNAME = "fallback.example.com"
```

---

## Frontend

Users manage custom domains through the settings page at `/app/settings/custom-domain`.

**Main component** ([`packages/frontend/src/lib/components/settings/CustomDomainManager.svelte`](https://github.com/lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/CustomDomainManager.svelte)):

```svelte
<script lang="ts">
  let hostname = $state('');
  let isSubmitting = $state(false);
  let error = $state<string | null>(null);

  async function handleSubmit() {
    try {
      isSubmitting = true;
      const data = await createCustomDomain(hostname.trim().toLowerCase());
      domain = data;
      dispatch('updated', data);
    } catch (e) {
      error = e.message;
    } finally {
      isSubmitting = false;
    }
  }

  async function handleVerify() {
    try {
      isVerifying = true;
      const data = await verifyCustomDomain();
      if (data.status === 'active') {
        domain = { ...domain, status: 'active' };
      }
    } finally {
      isVerifying = false;
    }
  }

  async function handleDelete() {
    if (!confirm('Delete custom domain? This cannot be undone.')) return;
    try {
      isDeleting = true;
      await deleteCustomDomain();
      domain = null;
      dispatch('deleted');
    } finally {
      isDeleting = false;
    }
  }
</script>

{#if domain}
  <div class="card">
    <div class="status-badge {getStatusBadgeClass(domain.status)}">
      {domain.status}
    </div>

    <p>Hostname: <code>{domain.hostname}</code></p>

    {#if domain.status === 'pending' || domain.status === 'error'}
      <div class="alert alert-warning">
        <h3>DNS Configuration Required</h3>

        <p>Add these records to your DNS:</p>

        <!-- CNAME Record -->
        <div class="mockup-code">
          <pre>Type: CNAME
Name: {domain.hostname}
Value: {domain.cname_target}</pre>
        </div>

        <!-- TXT Record (if provided) -->
        {#if domain.txt_name && domain.txt_value}
          <div class="mockup-code">
            <pre>Type: TXT
Name: {domain.txt_name}
Value: {domain.txt_value}</pre>
          </div>
        {/if}

        <button on:click={handleVerify} disabled={isVerifying}>
          {isVerifying ? 'Checking...' : 'Check Status'}
        </button>
      </div>
    {/if}

    <button on:click={handleDelete} class="btn-error" disabled={isDeleting}>
      {isDeleting ? 'Deleting...' : 'Delete Domain'}
    </button>
  </div>
{:else}
  <form on:submit|preventDefault={handleSubmit}>
    <input
      type="text"
      bind:value={hostname}
      placeholder="cdn.example.com"
      required
    />
    <button type="submit" disabled={isSubmitting}>
      {isSubmitting ? 'Adding...' : 'Add Domain'}
    </button>
  </form>
{/if}
```

**Status badge classes:**

```typescript
function getStatusBadgeClass(status: string): string {
  switch (status) {
    case 'active':
      return 'badge-success';    // Green
    case 'pending':
      return 'badge-warning';    // Yellow
    case 'error':
    case 'blocked':
      return 'badge-error';      // Red
    default:
      return 'badge-ghost';
  }
}
```

**API client** ([`packages/frontend/src/lib/api/operations/custom-domain.ts`](https://github.com/lissy93/pixelflare/blob/main/packages/frontend/src/lib/api/operations/custom-domain.ts)):

```typescript
export async function createCustomDomain(hostname: string) {
  return apiRequest('/v1/custom-domain', {
    method: 'POST',
    body: JSON.stringify({ hostname }),
    errorContext: 'Create custom domain'
  });
}

export async function verifyCustomDomain() {
  return apiRequest('/v1/custom-domain/verify', {
    method: 'POST',
    errorContext: 'Verify custom domain'
  });
}

export async function deleteCustomDomain() {
  return apiRequest('/v1/custom-domain', {
    method: 'DELETE',
    errorContext: 'Delete custom domain'
  });
}
```

### Embed URL Preferences

Users can configure whether embed codes use their custom domain or the default CDN host.

**Database field** ([`packages/database/schema.ts:378`](https://github.com/lissy93/pixelflare/blob/main/packages/database/schema.ts#L378)):

```typescript
embed_use_custom_domain: integer('embed_use_custom_domain').notNull().default(0)
```

**Settings UI** ([`packages/frontend/src/lib/components/settings/EmbedUrlSettings.svelte:28-112`](https://github.com/lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/EmbedUrlSettings.svelte#L28-L112)):

```svelte
<label>
  <input
    type="checkbox"
    bind:checked={useCustomDomain}
    on:change={handleToggle}
  />
  Use custom domain in embed codes
</label>

{#if useCustomDomain && !customDomain}
  <p class="text-warning">
    You need to configure a custom domain first
  </p>
{/if}
```

When enabled, embed code generators use the custom domain instead of `CDN_PUBLIC_HOST`.

---

## Edge Cases

### Verification Failures

If verification fails after 40 retries (20 minutes), the domain status changes to `error` and the last error message is stored.

Common errors:
- DNS records not propagated yet (wait longer, then manually verify)
- Wrong CNAME target (should point to fallback origin)
- Wrong TXT value (copy exact value from API response)
- Domain blocked by Cloudflare (policy violation, check email)

**Manual retry:** Users can click "Check Status" in the UI to trigger immediate verification without waiting for queue.

### Profile Visibility

If a user sets their profile to private after configuring a custom domain, the domain still works for images but profile pages redirect to the main site.

**Check happens on every request** ([`packages/api/src/routes/cdn/custom-domains.ts:217-267`](https://github.com/lissy93/pixelflare/blob/main/packages/api/src/routes/cdn/custom-domains.ts#L217-L267)):

```typescript
if (profileData?.profile_visibility !== 'public') {
  const baseHost = c.env.CDN_PUBLIC_HOST.startsWith('http')
    ? c.env.CDN_PUBLIC_HOST
    : `https://${c.env.CDN_PUBLIC_HOST}`;
  return Response.redirect(baseHost, 302);
}
```

This ensures private profiles are never exposed, even if the custom domain is active.

### Domain Deletion

When a user deletes their custom domain:

1. Record deleted from D1 (cascade deletes if user deleted)
2. Custom hostname deleted from Cloudflare (best effort)
3. KV cache invalidated

**Handler** ([`packages/api/src/routes/api/custom-domain.ts:203-213`](https://github.com/lissy93/pixelflare/blob/main/packages/api/src/routes/api/custom-domain.ts#L203-L213)):

```typescript
// Delete from Cloudflare
if (customDomain.cf_id) {
  await deleteCustomHostname(
    c.env.CLOUDFLARE_ZONE_ID,
    c.env.CLOUDFLARE_API_TOKEN,
    customDomain.cf_id
  );
}

// Delete from database
await deleteCustomDomain(db, auth.owner);

// Invalidate cache
await invalidateHostnameCache(c.env.KV_CACHE, customDomain.hostname);
```

If Cloudflare deletion fails (network error, invalid token), the database record is still deleted. This could leave orphaned hostnames in Cloudflare, but they won't route anywhere since the cache is invalidated.

### Cache Invalidation Timing

KV cache has a 1-hour TTL. This means domain changes can take up to an hour to propagate:

- Domain updated to different hostname: Old hostname cached for up to 1 hour
- Domain deleted: Old hostname cached for up to 1 hour
- Domain becomes inactive: Cached as active for up to 1 hour

**Mitigation:** Cache is explicitly invalidated on delete and update operations. But if the Worker crashes between database update and cache invalidation, stale data could persist.

**Future improvement:** Reduce TTL to 10 minutes or add cache validation checks.

### Queue Exhaustion

If the queue consumer falls behind (Cloudflare API outage, high load), messages can pile up.

**Protections:**
- Max retries enforced (40 attempts, then give up)
- Each message includes retry count
- Failed verifications logged but don't block queue
- Manual verification endpoint available

**Queue config** ([`packages/api/wrangler.dev.toml:53-57`](https://github.com/lissy93/pixelflare/blob/main/packages/api/wrangler.dev.toml#L53-L57)):

```toml
max_batch_size = 5
max_batch_timeout = 30
max_retries = 3  # Cloudflare-level retries (separate from app retries)
```

### Instance Limits

Cloudflare for SaaS includes 100 custom hostnames free on Enterprise plans. The code enforces a limit of 99 to prevent hitting the quota.

**Check** ([`packages/api/src/routes/api/custom-domain.ts:103-114`](https://github.com/lissy93/pixelflare/blob/main/packages/api/src/routes/api/custom-domain.ts#L103-L114)):

```typescript
if (!isUpdate) {
  const totalDomains = await getCustomDomainCount(db);
  if (totalDomains >= MAX_CUSTOM_DOMAINS) {  // 99
    throw new ValidationError(
      'Instance has reached maximum limit of 99 custom domains'
    );
  }
}
```

This limit is per-instance, not per-user. In multi-tenant deployments, you'd need a different approach (quotas per plan tier, waiting list, etc).

---

## Troubleshooting

### Domain stuck in pending

**Symptoms:** Domain shows `pending` status even after adding DNS records.

**Causes:**
- DNS not propagated yet (can take minutes to hours)
- Wrong CNAME target (check exact value from API)
- Wrong TXT value (copy exact string, no extra spaces)
- DNS provider issues (some providers delay CAA/TXT records)

**Solutions:**
1. Check DNS with `dig cdn.example.com` (should show CNAME to fallback)
2. Check TXT with `dig _acme-challenge.cdn.example.com TXT`
3. Wait 5-10 minutes for propagation
4. Click "Check Status" in UI for immediate verification
5. Check browser console for error messages

### Domain shows error status

**Symptoms:** Domain changes from `pending` to `error` with message in `last_error`.

**Common errors:**
- "CAA record prevents issuance" - Add CAA record allowing letsencrypt.org
- "CNAME not found" - DNS not propagated or wrong value
- "Hostname already exists" - Domain claimed by another Cloudflare account

**Solutions:**
1. Read exact error in `last_error` field
2. Fix DNS records based on error
3. Delete and recreate domain if needed
4. Contact Cloudflare support for blocked domains

### Images work but profile doesn't

**Symptoms:** Image URLs load but profile page redirects to main site.

**Cause:** Profile visibility set to `private` in user settings.

**Solution:** Change profile visibility to `public` in account settings.

### API routes return 403

**Symptoms:** Trying to access `/v1/*` on custom domain returns Forbidden.

**Cause:** API routes are blocked on custom domains for security.

**Solution:** Use default API host for API calls. Custom domains are for images and profiles only.

### Custom domain not resolving

**Symptoms:** DNS works but requests don't route to your content.

**Causes:**
- KV cache expired and database query failing
- Domain status changed to inactive
- Worker middleware not enabled

**Debug steps:**
1. Check domain status via `GET /v1/custom-domain`
2. Check KV cache key `custom_domain:cdn.example.com`
3. Check D1 database `custom_domains` table
4. Check Worker logs for errors
5. Verify `ENABLE_CUSTOM_DOMAINS='true'` in env

---

## File Reference

**Core implementation:**
- Database: [`packages/database/migrations/016_custom_domains.sql`](https://github.com/lissy93/pixelflare/blob/main/packages/database/migrations/016_custom_domains.sql)
- API routes: [`packages/api/src/routes/api/custom-domain.ts`](https://github.com/lissy93/pixelflare/blob/main/packages/api/src/routes/api/custom-domain.ts)
- Middleware: [`packages/api/src/middleware/custom-domain.ts`](https://github.com/lissy93/pixelflare/blob/main/packages/api/src/middleware/custom-domain.ts)
- CDN routing: [`packages/api/src/routes/cdn/custom-domains.ts`](https://github.com/lissy93/pixelflare/blob/main/packages/api/src/routes/cdn/custom-domains.ts)
- Path parsing: [`packages/api/src/lib/custom-domain-handler.ts`](https://github.com/lissy93/pixelflare/blob/main/packages/api/src/lib/custom-domain-handler.ts)

**Services:**
- Cloudflare API: [`packages/api/src/services/custom-domains/cloudflare-api.ts`](https://github.com/lissy93/pixelflare/blob/main/packages/api/src/services/custom-domains/cloudflare-api.ts)
- Database queries: [`packages/api/src/services/custom-domains/queries.ts`](https://github.com/lissy93/pixelflare/blob/main/packages/api/src/services/custom-domains/queries.ts)
- Verification: [`packages/api/src/services/custom-domains/verification.ts`](https://github.com/lissy93/pixelflare/blob/main/packages/api/src/services/custom-domains/verification.ts)
- Validation: [`packages/api/src/services/custom-domains/validation.ts`](https://github.com/lissy93/pixelflare/blob/main/packages/api/src/services/custom-domains/validation.ts)

**Queue:**
- Consumer: [`packages/api/src/queue/custom-domain-consumer.ts`](https://github.com/lissy93/pixelflare/blob/main/packages/api/src/queue/custom-domain-consumer.ts)

**Frontend:**
- Manager component: [`packages/frontend/src/lib/components/settings/CustomDomainManager.svelte`](https://github.com/lissy93/pixelflare/blob/main/packages/frontend/src/lib/components/settings/CustomDomainManager.svelte)
- API client: [`packages/frontend/src/lib/api/operations/custom-domain.ts`](https://github.com/lissy93/pixelflare/blob/main/packages/frontend/src/lib/api/operations/custom-domain.ts)

**Configuration:**
- Constants: [`packages/config/src/custom-domains.ts`](https://github.com/lissy93/pixelflare/blob/main/packages/config/src/custom-domains.ts)
- Terraform: [`terraform/main.tf`](https://github.com/lissy93/pixelflare/blob/main/terraform/main.tf) (lines 147-156, 239-243)
- Wrangler: [`packages/api/wrangler.dev.toml`](https://github.com/lissy93/pixelflare/blob/main/packages/api/wrangler.dev.toml) (lines 49-57)

**HTML rewriting:**
- Handlers: [`packages/api/src/lib/html-rewriter-handlers.ts`](https://github.com/lissy93/pixelflare/blob/main/packages/api/src/lib/html-rewriter-handlers.ts)
