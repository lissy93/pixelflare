---
title: "R2 Bucket Configuration Guide"
---

# R2 Bucket Configuration Guide

## Overview

The R2 bucket is accessed **exclusively through the Worker** using the `R2_BUCKET` binding. Direct public access to the bucket is **not required** and should remain disabled for security.

## How It Works

```
User Upload → Worker API (/v1/upload) → R2_BUCKET binding → R2 Storage
User Download → Worker CDN (/{owner}/{album}/{file}) → R2_BUCKET binding → R2 Storage
```

All access is mediated by the Worker, which handles authentication and authorization.

## Troubleshooting Upload Failures

If uploads are failing with "INTERNAL_ERROR", check these in order:

### 1. **MOST COMMON ISSUE:** Verify R2 Bucket Name Matches

The bucket name in `wrangler.toml` **must exactly match** what Terraform created:

```bash
# Check what Terraform created
cd terraform
terraform output r2_bucket_name
# Output: "pixflare-prod-images" (or similar)
```

**Update `wrangler.toml`:**
```toml
[[r2_buckets]]
binding = "R2_BUCKET"
bucket_name = "pixflare-prod-images"  # ← Must match Terraform output exactly!
```

**Common mismatch:**
- Terraform creates: `pixflare-prod-images` (with environment prefix)
- Wrangler has: `pixflare-images` (without prefix)
- **Result:** R2_BUCKET binding fails, uploads return INTERNAL_ERROR

**Quick fix:** Run the script to auto-sync Terraform outputs to wrangler config:
```bash
./scripts/generate-wrangler-config.sh prod
```

### 2. Check Worker Bindings in Dashboard

1. Go to **Cloudflare Dashboard** → **Workers & Pages**
2. Select your Worker (e.g., `pixflare-prod-api`)
3. Go to **Settings** → **Bindings**
4. Verify `R2_BUCKET` binding exists and points to the correct bucket

### 3. Verify Deployment Token Permissions

The API token used for `wrangler deploy` needs these permissions:
- **Account** → **Workers R2 Storage** → **Edit**
- **Account** → **Workers Scripts** → **Edit**

### 4. Check Worker Logs

View real-time logs to see the actual error:

```bash
# For production
wrangler tail pixflare-prod-api

# For development
wrangler tail pixflare-dev-api
```

With improved error handling, you should now see specific errors like:
- "R2_BUCKET binding missing" → Binding not configured
- "Failed to upload to storage: [specific R2 error]" → R2 API error
- "Invalid or expired upload token" → Token validation issue

## Advanced: Private Images & Album-Level Permissions

For your future reference - **yes, this is already implemented!**

### Per-Image Privacy

Images have an `is_private` flag. Private images:
- Return **403 Forbidden** if accessed without authentication
- Require the authenticated user to be the owner
- Work via the same CDN URL, but with auth check

**Code:** `packages/api/src/routes/cdn.ts:213-217`

### Album-Level Privacy (Not Yet Implemented)

You *could* implement album-level privacy by:
1. Adding `is_private` field to the `albums` table
2. Checking album privacy in the CDN route (cdn.ts)
3. Inherited by all images in that album

This is a simple extension of the existing image-level privacy.

### Auth Methods for CDN Access

Currently supported for private images:
- **API Key** in `Authorization: Bearer {key}` header
- **Cloudflare Access JWT** in cookie or header
- **Mock Auth** (dev only) via `X-Mock-Auth` header

## Do You Need Direct R2 Public Access?

**Short answer: No.**

The Worker serves as a secure proxy, providing:
- Authentication for private images
- Rate limiting
- Access logging
- Custom headers and caching
- Future features (watermarking, transformations, etc.)

Direct R2 public access would bypass all these features.

## Manual CORS Configuration (If Needed)

If you ever need direct bucket access (not recommended):

1. Go to **Cloudflare Dashboard** → **R2**
2. Select your bucket (e.g., `pixflare-prod-images`)
3. Go to **Settings** → **CORS Policy**
4. Add rules as needed

**Note:** This is rarely necessary since the Worker handles all access.
