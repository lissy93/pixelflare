# API Reference

PixelFlare provides a RESTful API for programmatic image management.

## Base URL

```
https://api.yourdomain.com/v1
```

## Authentication

All API requests require authentication via Bearer token:

```bash
Authorization: Bearer <your_api_key>
```

Or via Cloudflare Access JWT:

```bash
Cf-Access-Jwt-Assertion: <jwt_token>
```

## Endpoints

### Images

#### List Images

```http
GET /v1/images?limit=50&cursor=abc&album=photos&tag=vacation
```

**Query Parameters:**
- `limit` (optional): Number of results (default: 50, max: 100)
- `cursor` (optional): Pagination cursor
- `album` (optional): Filter by album
- `tag` (optional): Filter by tag
- `include_deleted` (optional): Include soft-deleted images

**Response:**
```json
{
  "data": [/* ImageResource array */],
  "next_cursor": "xyz123"
}
```

#### Create Image

```http
POST /v1/images
Content-Type: application/json

{
  "filename": "beach.jpg",
  "album": "vacation",
  "tags": ["beach", "summer"],
  "alt": "Sunset over the beach",
  "turnstile_token": "..."
}
```

**Response:** `201 Created` with ImageResource

#### Get Image

```http
GET /v1/images/:id
```

**Response:** `200 OK` with ImageResource

#### Update Image

```http
PATCH /v1/images/:id
Content-Type: application/json

{
  "filename": "beach-sunset.jpg",
  "album": "photos",
  "tags": ["beach", "sunset", "2025"],
  "alt": "Beautiful sunset"
}
```

**Response:** `200 OK` with updated ImageResource

#### Delete Image

```http
DELETE /v1/images/:id
```

**Response:** `200 OK` with ImageResource (soft deleted)

#### Generate Variants

```http
POST /v1/images/:id/variants
Content-Type: application/json

{
  "variants": ["w512", "thumb"]
}
```

**Response:** `202 Accepted` with ImageResource

### Albums

#### List Albums

```http
GET /v1/albums
```

#### Create Album

```http
POST /v1/albums
Content-Type: application/json

{
  "album": "vacation-2025",
  "title": "Vacation 2025",
  "description": "Summer vacation photos"
}
```

#### Get Album

```http
GET /v1/albums/:album
```

#### Update Album

```http
PATCH /v1/albums/:album
Content-Type: application/json

{
  "title": "Updated Title",
  "description": "New description"
}
```

#### Delete Album

```http
DELETE /v1/albums/:album
```

### Tags

#### List Tags

```http
GET /v1/tags
```

**Response:**
```json
{
  "data": [
    { "tag": "beach", "count": 15 },
    { "tag": "vacation", "count": 23 }
  ]
}
```

### API Keys

#### List API Keys

```http
GET /v1/keys
```

#### Create API Key

```http
POST /v1/keys
Content-Type: application/json

{
  "scopes": ["read", "write", "delete"]
}
```

**Response:**
```json
{
  "key": "pxf_abc123...", // Only shown once!
  "scopes": ["read", "write", "delete"],
  "created_at": "2025-01-01T00:00:00Z"
}
```

#### Revoke API Key

```http
DELETE /v1/keys/:keyId
```

## CDN URLs

Images are served from the CDN:

```
https://cdn.yourdomain.com/{owner}/{album}/{filename}
https://cdn.yourdomain.com/{owner}/{album}/{filename}/{variant}
https://cdn.yourdomain.com/{shortId}
```

**Variants:**
- `w128`, `w256`, `w512`, `w1024`, `w1536`, `w2048` - Width-constrained
- `thumb` - 128×128 square thumbnail
- `og-image` - 1200×630 social media card

## Rate Limits

- **Upload**: 10 requests/minute burst, 1000/day
- **API**: Standard Cloudflare limits
- **CDN Variant Miss**: 100 requests/minute per IP

## Error Responses

```json
{
  "code": "ERROR_CODE",
  "message": "Human-readable message",
  "details": { /* Additional context */ }
}
```

**Common Error Codes:**
- `INVALID_REQUEST` - Malformed request
- `UNAUTHORIZED` - Missing/invalid auth
- `NOT_FOUND` - Resource not found
- `RATE_LIMITED` - Rate limit exceeded
- `INVALID_FILE_TYPE` - Unsupported image format
- `FILE_TOO_LARGE` - File exceeds 100MB limit

## Examples

### Upload Workflow

```bash
# 1. Create image metadata
curl -X POST https://api.yourdomain.com/v1/images \
  -H "Authorization: Bearer $API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"filename": "photo.jpg", "album": "photos"}'

# Response includes upload_url

# 2. Upload file to signed URL
curl -X PUT "$UPLOAD_URL" \
  -H "Content-Type: image/jpeg" \
  --data-binary @photo.jpg

# 3. Image is now available on CDN
# https://cdn.yourdomain.com/owner/photos/photo
```

### Filtering

```bash
# Get all images in an album
curl "https://api.yourdomain.com/v1/images?album=vacation" \
  -H "Authorization: Bearer $API_KEY"

# Get all images with a tag
curl "https://api.yourdomain.com/v1/images?tag=beach" \
  -H "Authorization: Bearer $API_KEY"
```
