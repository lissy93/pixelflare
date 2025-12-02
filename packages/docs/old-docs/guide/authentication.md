---
title: "Authentication"
---

# Authentication

PixelFlare uses Cloudflare Access for authentication, with GitHub as the identity provider.

## How It Works

1. User visits `app.yourdomain.com`
2. Cloudflare Access intercepts and redirects to GitHub OAuth
3. User authenticates with GitHub
4. Access issues a JWT cookie
5. Frontend extracts JWT and sends to API in Authorization header
6. API verifies JWT against Cloudflare's public keys

## Authentication Methods

### Browser (Cloudflare Access)

When accessing the web UI, authentication is handled automatically by Cloudflare Access. The JWT is stored as a cookie and extracted by the frontend.

### API Key

For programmatic access, create an API key in the dashboard:

```bash
curl https://api.yourdomain.com/v1/images \
  -H "Authorization: Bearer pxf_your_api_key"
```

API keys can have scoped permissions:
- `images:read` - List and view images
- `images:write` - Upload and update images
- `images:delete` - Delete images
- `albums:read` - List albums
- `albums:write` - Create and update albums
- `albums:delete` - Delete albums

### JWT Token

You can also use Access JWTs directly:

```bash
curl https://api.yourdomain.com/v1/images \
  -H "Authorization: Bearer eyJhbG..."
```

## Cross-Subdomain Architecture

PixelFlare uses separate subdomains:
- `app.yourdomain.com` - Frontend (protected by Access)
- `api.yourdomain.com` - API (JWT validation in Worker)
- `cdn.yourdomain.com` - CDN (public for images, auth for private)

Since Access cookies are scoped per-subdomain, the frontend extracts the JWT client-side and sends it to the API in the Authorization header.

## Private Images

Images can be marked as private. Private images:
- Require authentication to access
- Only visible to the owner
- Return 403 for unauthenticated requests
- Work with both API keys and JWTs

## Development Mode

In local development (`ENVIRONMENT=development`):
- Authentication is bypassed
- All requests use a mock "dev-user" account
- No GitHub OAuth needed

## Restricting Access

You can restrict who can access your instance:

```hcl
# terraform.tfvars
allowed_emails = ["admin@example.com"]
allowed_email_domains = ["company.com"]
```

Only users matching these rules can authenticate.
