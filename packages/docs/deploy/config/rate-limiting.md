---
title: Rate Limiting
description: Understand and configure rate limits to prevent API abuse while ensuring fair usage across your Pixflare instance
head:
  - - meta
    - name: keywords
      content: rate limiting, api rate limits, cloudflare workers kv, abuse prevention, rate limit configuration
  - - meta
    - property: og:title
      content: Rate Limiting - Pixflare Documentation
  - - meta
    - property: og:description
      content: Learn how rate limiting works in Pixflare and how to customize limits for your deployment
mermaid: true
---

# Rate Limiting

Prevent API abuse by restricting how many requests clients can make within time windows. Pixflare uses a fixed window counter algorithm with Cloudflare Workers KV storage.

## Why It's Needed

Without rate limits, malicious users could spam uploads, generate thousands of variants on-demand, or hammer analytics endpoints. Short-term rate limits prevent abuse, while usage quotas enforce long-term fair usage.

## Default Limits

Pixflare applies rate limits to four key areas:

- **Uploads**: 10 requests per minute (tracked by user owner)
- **CDN variant generation**: 1000 requests per minute (tracked by IP address)
- **Analytics queries**: 100 requests per minute (tracked by user owner)
- **AI reanalysis**: 1 request per 28 days (tracked per image ID)

When exceeded, clients receive a 429 Too Many Requests response. CDN requests gracefully degrade by serving original images instead of rejecting the request.

## Configuration

Rate limits are defined in config files, not environment variables. To customize, edit the relevant file and rebuild:

**Upload limits** - Edit `packages/config/src/api.ts`:
```typescript
export const RATE_LIMIT_UPLOAD_BURST = 10; // Requests per minute
export const RATE_LIMIT_UPLOAD_WINDOW_MS = 60_000; // Window duration
```

**CDN limits** - Edit `packages/config/src/security.ts`:
```typescript
export const RATE_LIMIT_CDN_MAX = 1000; // Requests per minute
export const RATE_LIMIT_WINDOW_MS = 60 * 1000; // Window duration
```

**AI cooldown** - Edit `packages/config/src/ai-classification.ts`:
```typescript
export const AI_PROCESSING = {
  REANALYSIS_COOLDOWN_DAYS: 28,
};
```

**Analytics limits** - Edit `packages/api/src/routes/api/analytics.ts:30`:
```typescript
const rateLimit = await checkRateLimit(c.env.KV_CACHE, `analytics:${auth.owner}`, 100, 60000);
```

After changes, rebuild and deploy:
```bash
pnpm --filter @pixflare/config build && pnpm --filter @pixflare/api build && pnpm deploy:prod
```

All users share the same limits. Per-user customization requires code modifications to check user tier.

## How it Works

Pixflare uses a fixed window counter algorithm. Each client gets a counter in KV storage (e.g., `ratelimit:upload:user@example.com`) that tracks requests within a time window (usually 1 minute). When the counter exceeds the limit, requests are rejected with 429 status. KV automatically cleans up expired counters via TTL.

```mermaid
sequenceDiagram
    participant Client
    participant Worker as Worker (rate-limit.ts)
    participant KV as KV Storage

    Client->>Worker: Make request (upload, CDN, analytics)
    Worker->>KV: Read counter for key<br/>(e.g., "ratelimit:upload:user@example.com")

    alt Window expired or doesn't exist
        KV-->>Worker: null or expired data
        Worker->>KV: Create new window<br/>(count=1, resetAt=now+60s)
        Worker-->>Client: 200 OK (request allowed)
    else Within active window
        KV-->>Worker: {count: 5, resetAt: 1704067200}
        Worker->>Worker: Increment count (6)

        alt Under limit
            Worker->>KV: Update count (6) with TTL
            Worker-->>Client: 200 OK (remaining: 4)
        else Exceeded limit
            Worker-->>Client: 429 Rate Limited (remaining: 0)
        end
    end
```

**Trade-offs**: Fixed windows allow bursts at boundaries (e.g., 10 requests at 10:00:59, then 10 more at 10:01:00). KV's eventual consistency means concurrent requests might slightly exceed limits. This is acceptable for abuse prevention in most deployments.

**Why KV**: Globally distributed, built-in TTL, included in Workers plan. Cheaper and simpler than Durable Objects or D1 for simple counters.
