---
title: API Reference
description: Complete API reference for all endpoints
priority: 50
---

# API

With Pixelflare, anything which can be done via our UI, can also be achieved programatically using the REST API.
Enabling you to integrate into your workflows, automate tasks, and manage your media at scale.

## Usage

1. Create your API key in [Settings → API Keys](https://pixelflare.cc/app/settings/api-keys), with your desired scopes, permissions, access IPs and expiration
2. Use the API key as a Bearer token in the `Authorization` header of your requests
3. Visit the [API Documentation](https://pixelflare.cc/api/v1/docs) for full listing of all endpoints, parameters, and responses

---

## API Reference

<!-- NOTE:
  The following content is auto-generated from the OpenAPI spec.
  Do not edit it manually, as it will be overwritten!
  To update, run: pnpm docs:gen:api
-->

<!-- START_API_DOCS -->

:::tip Tip
We also have [Interactive API Documentation](https://pixelflare.cc/api/v1/docs) which is much easier to navigate.
:::

:::info Note
The below content was auto-generated from our [`openapi.json`](https://pixelflare.cc/api/v1/openapi.json)in Nov 2026 from version 1.0.0 of the spec. It contains all 65 endpoints, 16 resource groups and 89 (26 POST · 43 GET · 8 PATCH · 12 DELETE).
It will re-generate on the next major update, unless triggered sooner with `make docs-gen`.
:::

**Contents**

- **Media Management**
  - [Images](#images)
  - [Albums](#albums)
  - [Tags](#tags)
  - [Favourites](#favourites)
  - [Events](#events)
- **Configuration**
  - [Settings](#settings)
  - [API Keys](#api-keys)
  - [Backup](#backup)
  - [Custom Domains](#custom-domains)
  - [Webhooks](#webhooks)
- **Stats & Logs**
  - [Analytics](#analytics)
  - [Audit Logs](#audit-logs)
- **Public**
  - [Public Profiles](#public-profiles)
- **CDN**
  - [Image Serving](#image-serving)
- **Misc**
  - [Status](#status)
  - [MCP](#mcp)

---

### Images

The `/images` endpoint covers everything from uploading, retrieving, updating, deleting, and managing image variants.

#### <span class="method-badge method-get">GET</span> /images {#get-images}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Returns a paginated list of images with optional filtering by album, tags, search terms, date range, and more. Returns 401 if unauthorized.

**Parameters:**

- **`limit`** (query) <span class="optional-badge">optional</span>
  - **Type:** `integer`
  - **Description:** Number of images to return (max 200)
  - **Example:** `10`
  - **Default:** `10`
- **`cursor`** (query) <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Pagination cursor from previous response
  - **Example:** `img_xyz789`
- **`album`** (query) <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Filter by album slug
  - **Example:** `vacation-2024`
- **`tag`** (query) <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Filter by tag(s) - comma-separated for AND logic
  - **Example:** `nature,sunset`
- **`search`** (query) <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Search by filename, alt text, or tags
  - **Example:** `sunset beach`
- **`sort`** (query) <span class="optional-badge">optional</span>
  - **Type:** `"relevance" | "recent" | "bytes" | "requests"`
  - **Description:** Sort order: relevance (if searching), recent (newest first), bytes (largest first), or requests (most requested first, uses offset pagination)
  - **Example:** `recent`
  - **Default:** `recent`
- **`offset`** (query) <span class="optional-badge">optional</span>
  - **Type:** `number`
  - **Description:** Offset for pagination (used with sort=requests instead of cursor)
- **`include_deleted`** (query) <span class="optional-badge">optional</span>
  - **Type:** `boolean`
  - **Description:** Include soft-deleted images
  - **Default:** `false`
- **`is_favourited`** (query) <span class="optional-badge">optional</span>
  - **Type:** `boolean`
  - **Description:** Filter by favourite status
  - **Example:** `true`
- **`from`** (query) <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Filter by creation date (start, YYYY-MM-DD)
  - **Example:** `2024-01-01`
- **`to`** (query) <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Filter by creation date (end, YYYY-MM-DD)
  - **Example:** `2024-12-31`
- **`include_metadata`** (query) <span class="optional-badge">optional</span>
  - **Type:** `boolean`
  - **Description:** Include tags and favourite status (set to false for better performance when metadata not needed)
  - **Example:** `true`
  - **Default:** `true`

**Responses:**

**200:** Paginated list of images

**Response 200:**

- **`data`** <span class="required-badge">required</span>
  - **Type:** `any[]`
  - **Description:** Array of items in this page
- **`next_cursor`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Cursor for next page (null if no more pages)
  - **Example:** `"img_xyz789"`

**400:** Bad Request - Invalid input or validation error

**Response 400:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-post">POST</span> /images {#post-images}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Creates a new image resource and returns a signed upload URL. PUT the image file to that URL within 1 hour. It needs no other authentication, and works once. Returns 401 if unauthorized.

**Request Body:**

- **`filename`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Your image filename with extension
  - **Example:** `"sunset.jpg"`
- **`content_type`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** MIME type - we'll detect it if you don't provide it
  - **Example:** `"image/jpeg"`
- **`size_bytes`** <span class="optional-badge">optional</span>
  - **Type:** `integer`
  - **Description:** File size in bytes - max 100MB
  - **Example:** `1048576`
- **`width`** <span class="optional-badge">optional</span>
  - **Type:** `integer`
  - **Description:** Width in pixels - we'll extract this from your file
  - **Example:** `1920`
- **`height`** <span class="optional-badge">optional</span>
  - **Type:** `integer`
  - **Description:** Height in pixels - we'll extract this too
  - **Example:** `1080`
- **`album`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Album to file the image in - defaults to "images"
  - **Example:** `"vacation-2024"`
- **`tags`** <span class="optional-badge">optional</span>
  - **Type:** `string[]`
  - **Description:** Tags for organising your images
  - **Example:** `["nature","sunset","beach"]`
- **`strip_metadata`** <span class="optional-badge">optional</span>
  - **Type:** `boolean`
  - **Description:** Remove EXIF data from the image
  - **Example:** `true`
- **`alt`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Alt text for accessibility
  - **Example:** `"A stunning sunset over the Pacific Ocean"`
- **`nsfw`** <span class="optional-badge">optional</span>
  - **Type:** `boolean`
  - **Description:** Is this image NSFW?
- **`license`** <span class="optional-badge">optional</span>
  - **Type:** `any`
  - **Description:** License for your image
  - **Example:** `"cc-by"`
- **`visibility`** <span class="optional-badge">optional</span>
  - **Type:** `"public" | "private" | "unlisted"`
  - **Description:** Who can see this? public (show in "all images" + accessible to anyone), unlisted (in album if album is public + accessible with link), or private (never on profile + owner only). Defaults to unlisted
  - **Example:** `"public"`
- **`expiration`** <span class="optional-badge">optional</span>
  - **Type:** `"forever" | "1hour" | "1day" | "1week" | "1month" | "1year"`
  - **Description:** How long until it expires and is deleted. Defaults to forever
  - **Example:** `"1week"`
- **`encrypt`** <span class="optional-badge">optional</span>
  - **Type:** `boolean`
  - **Description:** Encrypt image at rest with AES-256-GCM
- **`embed_license`** <span class="optional-badge">optional</span>
  - **Type:** `boolean`
  - **Description:** Embed license information in file metadata (XMP/IPTC/EXIF)
- **`turnstile_token`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Cloudflare Turnstile token for bot protection
  - **Example:** `"eyJ..."`

**Responses:**

**201:** Image resource created with upload URL

**Response 201:**

- **`id`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Unique image identifier
  - **Example:** `"img_abc123"`
- **`owner`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Owner email address
  - **Example:** `"user@example.com"`
- **`filename`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image filename with extension
  - **Example:** `"sunset.jpg"`
- **`album`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Album slug this image belongs to
  - **Example:** `"vacation-2024"`
- **`tags`** <span class="required-badge">required</span>
  - **Type:** `string[]`
  - **Description:** Tags associated with this image
  - **Example:** `["nature","sunset","beach"]`
- **`urls`** <span class="required-badge">required</span>
  - **Type:** `object`
  - **Description:** Image URLs for different variants
- **`upload`** <span class="required-badge">required</span>
  - **Type:** `object`
  - **Description:** Upload details (only present immediately after image creation)
- **`info`** <span class="required-badge">required</span>
  - **Type:** `object`
  - **Description:** Image file information
- **`status`** <span class="required-badge">required</span>
  - **Type:** `object`
  - **Description:** Image status information
- **`alt`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Alt text for accessibility
  - **Example:** `"A beautiful sunset over the ocean"`
- **`nsfw`** <span class="required-badge">required</span>
  - **Type:** `boolean`
  - **Description:** Whether image contains NSFW content
- **`license`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image license type
  - **Example:** `"cc-by"`
- **`visibility`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image visibility setting
  - **Example:** `"public"`
- **`expiration_date`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Auto-delete expiration date (null for permanent)
- **`is_private`** <span class="required-badge">required</span>
  - **Type:** `boolean`
  - **Description:** Whether image requires authentication to view
- **`is_favourited`** <span class="required-badge">required</span>
  - **Type:** `boolean`
  - **Description:** Whether the current user has favourited this image
- **`created_at`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image creation timestamp
  - **Example:** `"2025-11-10T22:00:00.000Z"`
- **`updated_at`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Last update timestamp
  - **Example:** `"2025-11-10T22:00:00.000Z"`

**400:** Bad Request - Invalid input or validation error

**Response 400:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**409:** Conflict - Resource already exists

**Response 409:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-get">GET</span> /images/{id} {#get-images-id}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Returns a single image by ID. Returns 401 if unauthorized or 404 if not found.

**Parameters:**

- **`id`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image ID
  - **Example:** `img_abc123`

**Responses:**

**200:** Image resource or array of resources (for batch requests)

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**403:** Forbidden - Insufficient permissions

**Response 403:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**404:** Not Found - Resource does not exist

**Response 404:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-patch">PATCH</span> /images/{id} {#patch-images-id}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Updates image metadata (filename, album, tags, alt text, etc.). Returns 401 if unauthorized or 404 if not found.

**Parameters:**

- **`id`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image ID
  - **Example:** `img_abc123`

**Request Body:**

- **`filename`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Rename the file - old URLs will redirect
  - **Example:** `"renamed-sunset.jpg"`
- **`album`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Move to a different album
  - **Example:** `"nature-photos"`
- **`tags`** <span class="optional-badge">optional</span>
  - **Type:** `string[]`
  - **Description:** Replace all tags with these ones
  - **Example:** `["nature","ocean"]`
- **`alt`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Update the alt text
  - **Example:** `"An even more stunning sunset over the Pacific"`
- **`nsfw`** <span class="optional-badge">optional</span>
  - **Type:** `boolean`
  - **Description:** Change NSFW status
- **`license`** <span class="optional-badge">optional</span>
  - **Type:** `any`
  - **Description:** Change the license
  - **Example:** `"cc-by-sa"`
- **`visibility`** <span class="optional-badge">optional</span>
  - **Type:** `"public" | "private" | "unlisted"`
  - **Description:** Change visibility - public (show in "all images" + accessible to anyone), unlisted (in album if album is public + accessible with link), or private (never on profile + owner only)
  - **Example:** `"private"`
- **`expiration`** <span class="optional-badge">optional</span>
  - **Type:** `"forever" | "1hour" | "1day" | "1week" | "1month" | "1year"`
  - **Description:** Change when it expires, counted from now. forever removes the expiry
  - **Example:** `"forever"`
- **`is_private`** <span class="optional-badge">optional</span>
  - **Type:** `boolean`
  - **Description:** Alternative way to set privacy
- **`embed_license`** <span class="optional-badge">optional</span>
  - **Type:** `boolean`
  - **Description:** Whether to embed license in file metadata on next upload/replace

**Responses:**

**200:** Updated image resource

**Response 200:**

- **`id`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Unique image identifier
  - **Example:** `"img_abc123"`
- **`owner`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Owner email address
  - **Example:** `"user@example.com"`
- **`filename`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image filename with extension
  - **Example:** `"sunset.jpg"`
- **`album`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Album slug this image belongs to
  - **Example:** `"vacation-2024"`
- **`tags`** <span class="required-badge">required</span>
  - **Type:** `string[]`
  - **Description:** Tags associated with this image
  - **Example:** `["nature","sunset","beach"]`
- **`urls`** <span class="required-badge">required</span>
  - **Type:** `object`
  - **Description:** Image URLs for different variants
- **`upload`** <span class="required-badge">required</span>
  - **Type:** `object`
  - **Description:** Upload details (only present immediately after image creation)
- **`info`** <span class="required-badge">required</span>
  - **Type:** `object`
  - **Description:** Image file information
- **`status`** <span class="required-badge">required</span>
  - **Type:** `object`
  - **Description:** Image status information
- **`alt`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Alt text for accessibility
  - **Example:** `"A beautiful sunset over the ocean"`
- **`nsfw`** <span class="required-badge">required</span>
  - **Type:** `boolean`
  - **Description:** Whether image contains NSFW content
- **`license`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image license type
  - **Example:** `"cc-by"`
- **`visibility`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image visibility setting
  - **Example:** `"public"`
- **`expiration_date`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Auto-delete expiration date (null for permanent)
- **`is_private`** <span class="required-badge">required</span>
  - **Type:** `boolean`
  - **Description:** Whether image requires authentication to view
- **`is_favourited`** <span class="required-badge">required</span>
  - **Type:** `boolean`
  - **Description:** Whether the current user has favourited this image
- **`created_at`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image creation timestamp
  - **Example:** `"2025-11-10T22:00:00.000Z"`
- **`updated_at`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Last update timestamp
  - **Example:** `"2025-11-10T22:00:00.000Z"`

**400:** Bad Request - Invalid input or validation error

**Response 400:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**403:** Forbidden - Insufficient permissions

**Response 403:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**404:** Not Found - Resource does not exist

**Response 404:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**409:** Conflict - Resource already exists

**Response 409:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-delete">DELETE</span> /images/{id} {#delete-images-id}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Soft-deletes an image (marks as deleted but keeps data for recovery). Returns 401 if unauthorized or 404 if not found.

**Parameters:**

- **`id`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image ID
  - **Example:** `img_abc123`

**Responses:**

**200:** Image deleted successfully

**Response 200:**

- **`id`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Unique image identifier
  - **Example:** `"img_abc123"`
- **`owner`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Owner email address
  - **Example:** `"user@example.com"`
- **`filename`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image filename with extension
  - **Example:** `"sunset.jpg"`
- **`album`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Album slug this image belongs to
  - **Example:** `"vacation-2024"`
- **`tags`** <span class="required-badge">required</span>
  - **Type:** `string[]`
  - **Description:** Tags associated with this image
  - **Example:** `["nature","sunset","beach"]`
- **`urls`** <span class="required-badge">required</span>
  - **Type:** `object`
  - **Description:** Image URLs for different variants
- **`upload`** <span class="required-badge">required</span>
  - **Type:** `object`
  - **Description:** Upload details (only present immediately after image creation)
- **`info`** <span class="required-badge">required</span>
  - **Type:** `object`
  - **Description:** Image file information
- **`status`** <span class="required-badge">required</span>
  - **Type:** `object`
  - **Description:** Image status information
- **`alt`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Alt text for accessibility
  - **Example:** `"A beautiful sunset over the ocean"`
- **`nsfw`** <span class="required-badge">required</span>
  - **Type:** `boolean`
  - **Description:** Whether image contains NSFW content
- **`license`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image license type
  - **Example:** `"cc-by"`
- **`visibility`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image visibility setting
  - **Example:** `"public"`
- **`expiration_date`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Auto-delete expiration date (null for permanent)
- **`is_private`** <span class="required-badge">required</span>
  - **Type:** `boolean`
  - **Description:** Whether image requires authentication to view
- **`is_favourited`** <span class="required-badge">required</span>
  - **Type:** `boolean`
  - **Description:** Whether the current user has favourited this image
- **`created_at`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image creation timestamp
  - **Example:** `"2025-11-10T22:00:00.000Z"`
- **`updated_at`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Last update timestamp
  - **Example:** `"2025-11-10T22:00:00.000Z"`

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**403:** Forbidden - Insufficient permissions

**Response 403:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**404:** Not Found - Resource does not exist

**Response 404:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-post">POST</span> /images/{id}/restore {#post-images-id-restore}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Restores a soft-deleted image. Returns 401 if unauthorized or 404 if not found.

**Parameters:**

- **`id`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image ID
  - **Example:** `img_abc123`

**Responses:**

**200:** Restored image resource

**Response 200:**

- **`id`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Unique image identifier
  - **Example:** `"img_abc123"`
- **`owner`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Owner email address
  - **Example:** `"user@example.com"`
- **`filename`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image filename with extension
  - **Example:** `"sunset.jpg"`
- **`album`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Album slug this image belongs to
  - **Example:** `"vacation-2024"`
- **`tags`** <span class="required-badge">required</span>
  - **Type:** `string[]`
  - **Description:** Tags associated with this image
  - **Example:** `["nature","sunset","beach"]`
- **`urls`** <span class="required-badge">required</span>
  - **Type:** `object`
  - **Description:** Image URLs for different variants
- **`upload`** <span class="required-badge">required</span>
  - **Type:** `object`
  - **Description:** Upload details (only present immediately after image creation)
- **`info`** <span class="required-badge">required</span>
  - **Type:** `object`
  - **Description:** Image file information
- **`status`** <span class="required-badge">required</span>
  - **Type:** `object`
  - **Description:** Image status information
- **`alt`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Alt text for accessibility
  - **Example:** `"A beautiful sunset over the ocean"`
- **`nsfw`** <span class="required-badge">required</span>
  - **Type:** `boolean`
  - **Description:** Whether image contains NSFW content
- **`license`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image license type
  - **Example:** `"cc-by"`
- **`visibility`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image visibility setting
  - **Example:** `"public"`
- **`expiration_date`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Auto-delete expiration date (null for permanent)
- **`is_private`** <span class="required-badge">required</span>
  - **Type:** `boolean`
  - **Description:** Whether image requires authentication to view
- **`is_favourited`** <span class="required-badge">required</span>
  - **Type:** `boolean`
  - **Description:** Whether the current user has favourited this image
- **`created_at`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image creation timestamp
  - **Example:** `"2025-11-10T22:00:00.000Z"`
- **`updated_at`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Last update timestamp
  - **Example:** `"2025-11-10T22:00:00.000Z"`

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**403:** Forbidden - Insufficient permissions

**Response 403:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**404:** Not Found - Resource does not exist

**Response 404:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-delete">DELETE</span> /images/{id}/permanent {#delete-images-id-permanent}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Permanently deletes an image from R2 storage and database. ONLY works on images that have already been soft-deleted. Returns 401 if unauthorized, 404 if not found, or 400 if image is not deleted.

**Parameters:**

- **`id`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image ID
  - **Example:** `img_abc123`

**Responses:**

**200:** Image permanently deleted

**400:** Bad Request - Invalid input or validation error

**Response 400:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**403:** Forbidden - Insufficient permissions

**Response 403:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**404:** Not Found - Resource does not exist

**Response 404:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-get">GET</span> /images/{id}/variants {#get-images-id-variants}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Returns a list of all existing variants (preset and custom) for an image. Returns 401 if unauthorized or 404 if not found.

**Parameters:**

- **`id`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image ID
  - **Example:** `img_abc123`

**Responses:**

**200:** List of existing variants

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**403:** Forbidden - Insufficient permissions

**Response 403:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**404:** Not Found - Resource does not exist

**Response 404:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-post">POST</span> /images/{id}/variants {#post-images-id-variants}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Triggers generation of image variants (thumbnails, optimized versions) in the background. Returns 401 if unauthorized or 404 if not found.

**Parameters:**

- **`id`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image ID
  - **Example:** `img_abc123`

**Request Body:**

- **`variants`** <span class="required-badge">required</span>
  - **Type:** `"original" | "w128" | "w256" | "w512" | "w1024" | "w1536" | "w2048" | "thumb" | "og-image"[]`
  - **Description:** List of variant presets to generate
  - **Example:** `["thumbnail","preview"]`

**Responses:**

**202:** Variant generation queued

**Response 202:**

- **`id`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Unique image identifier
  - **Example:** `"img_abc123"`
- **`owner`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Owner email address
  - **Example:** `"user@example.com"`
- **`filename`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image filename with extension
  - **Example:** `"sunset.jpg"`
- **`album`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Album slug this image belongs to
  - **Example:** `"vacation-2024"`
- **`tags`** <span class="required-badge">required</span>
  - **Type:** `string[]`
  - **Description:** Tags associated with this image
  - **Example:** `["nature","sunset","beach"]`
- **`urls`** <span class="required-badge">required</span>
  - **Type:** `object`
  - **Description:** Image URLs for different variants
- **`upload`** <span class="required-badge">required</span>
  - **Type:** `object`
  - **Description:** Upload details (only present immediately after image creation)
- **`info`** <span class="required-badge">required</span>
  - **Type:** `object`
  - **Description:** Image file information
- **`status`** <span class="required-badge">required</span>
  - **Type:** `object`
  - **Description:** Image status information
- **`alt`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Alt text for accessibility
  - **Example:** `"A beautiful sunset over the ocean"`
- **`nsfw`** <span class="required-badge">required</span>
  - **Type:** `boolean`
  - **Description:** Whether image contains NSFW content
- **`license`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image license type
  - **Example:** `"cc-by"`
- **`visibility`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image visibility setting
  - **Example:** `"public"`
- **`expiration_date`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Auto-delete expiration date (null for permanent)
- **`is_private`** <span class="required-badge">required</span>
  - **Type:** `boolean`
  - **Description:** Whether image requires authentication to view
- **`is_favourited`** <span class="required-badge">required</span>
  - **Type:** `boolean`
  - **Description:** Whether the current user has favourited this image
- **`created_at`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image creation timestamp
  - **Example:** `"2025-11-10T22:00:00.000Z"`
- **`updated_at`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Last update timestamp
  - **Example:** `"2025-11-10T22:00:00.000Z"`

**400:** Bad Request - Invalid input or validation error

**Response 400:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**403:** Forbidden - Insufficient permissions

**Response 403:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**404:** Not Found - Resource does not exist

**Response 404:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-delete">DELETE</span> /images/{id}/variants/{variantKey} {#delete-images-id-variants-variantkey}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Deletes a specific variant (preset or custom) from R2 storage and invalidates CDN cache. For custom variants, this frees up a slot toward the 100-variant limit. Returns 401 if unauthorized or 404 if not found.

**Parameters:**

- **`id`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image ID
  - **Example:** `img_abc123`
- **`variantKey`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Variant key (preset name like "w128" or custom key like "w800-h600-q80-fitcover")
  - **Example:** `w128`

**Responses:**

**200:** Variant deleted successfully

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**403:** Forbidden - Insufficient permissions

**Response 403:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**404:** Not Found - Resource does not exist

**Response 404:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-post">POST</span> /images/{id}/variants/{variantKey}/invalidate-cache {#post-images-id-variants-variantkey-invalidate-cache}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Purges CDN cache for a specific variant without deleting it from R2 storage. Useful for forcing regeneration or clearing stale cache. Returns 401 if unauthorized or 404 if not found.

**Parameters:**

- **`id`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image ID
  - **Example:** `img_abc123`
- **`variantKey`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Variant key (preset name like "w128" or custom key like "w800-h600-q80-fitcover")
  - **Example:** `w128`

**Responses:**

**200:** Cache invalidated successfully

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**403:** Forbidden - Insufficient permissions

**Response 403:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**404:** Not Found - Resource does not exist

**Response 404:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-post">POST</span> /images/{id}/variants/{variantKey}/regenerate {#post-images-id-variants-variantkey-regenerate}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Deletes variant from R2, invalidates cache, and triggers regeneration. For preset variants, queues background generation. For custom variants, returns status indicating manual re-request needed. Returns 401 if unauthorized or 404 if not found.

**Parameters:**

- **`id`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image ID
  - **Example:** `img_abc123`
- **`variantKey`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Variant key (preset name like "w128" or custom key like "w800-h600-q80-fitcover")
  - **Example:** `w128`

**Responses:**

**200:** Variant regeneration initiated

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**403:** Forbidden - Insufficient permissions

**Response 403:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**404:** Not Found - Resource does not exist

**Response 404:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-post">POST</span> /images/{id}/complete {#post-images-id-complete}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Marks an image upload as complete after the file has been uploaded to R2. Returns 401 if unauthorized or 404 if not found.

**Parameters:**

- **`id`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image ID
  - **Example:** `img_abc123`

**Responses:**

**200:** Upload completed successfully

**Response 200:**

- **`id`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Unique image identifier
  - **Example:** `"img_abc123"`
- **`owner`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Owner email address
  - **Example:** `"user@example.com"`
- **`filename`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image filename with extension
  - **Example:** `"sunset.jpg"`
- **`album`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Album slug this image belongs to
  - **Example:** `"vacation-2024"`
- **`tags`** <span class="required-badge">required</span>
  - **Type:** `string[]`
  - **Description:** Tags associated with this image
  - **Example:** `["nature","sunset","beach"]`
- **`urls`** <span class="required-badge">required</span>
  - **Type:** `object`
  - **Description:** Image URLs for different variants
- **`upload`** <span class="required-badge">required</span>
  - **Type:** `object`
  - **Description:** Upload details (only present immediately after image creation)
- **`info`** <span class="required-badge">required</span>
  - **Type:** `object`
  - **Description:** Image file information
- **`status`** <span class="required-badge">required</span>
  - **Type:** `object`
  - **Description:** Image status information
- **`alt`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Alt text for accessibility
  - **Example:** `"A beautiful sunset over the ocean"`
- **`nsfw`** <span class="required-badge">required</span>
  - **Type:** `boolean`
  - **Description:** Whether image contains NSFW content
- **`license`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image license type
  - **Example:** `"cc-by"`
- **`visibility`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image visibility setting
  - **Example:** `"public"`
- **`expiration_date`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Auto-delete expiration date (null for permanent)
- **`is_private`** <span class="required-badge">required</span>
  - **Type:** `boolean`
  - **Description:** Whether image requires authentication to view
- **`is_favourited`** <span class="required-badge">required</span>
  - **Type:** `boolean`
  - **Description:** Whether the current user has favourited this image
- **`created_at`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image creation timestamp
  - **Example:** `"2025-11-10T22:00:00.000Z"`
- **`updated_at`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Last update timestamp
  - **Example:** `"2025-11-10T22:00:00.000Z"`

**400:** Bad Request - Invalid input or validation error

**Response 400:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**403:** Forbidden - Insufficient permissions

**Response 403:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**404:** Not Found - Resource does not exist

**Response 404:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-get">GET</span> /images/{id}/ai {#get-images-id-ai}

Retrieve AI-generated classification, caption, and metadata for a specific image

**Parameters:**

- **`id`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image ID
  - **Example:** `img_abc123`

**Responses:**

**200:** AI analysis data

**Response 200:**

- **`image_id`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image ID
  - **Example:** `"abc123def456"`
- **`labels`** <span class="required-badge">required</span>
  - **Type:** `string[]`
  - **Description:** Classification labels
  - **Example:** `["cat","animal","pet"]`
- **`label_scores`** <span class="required-badge">required</span>
  - **Type:** `number[]`
  - **Description:** Confidence scores for each label (0-1)
  - **Example:** `[0.95,0.87,0.82]`
- **`caption`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** AI-generated caption describing the image
  - **Example:** `"A fluffy orange cat sitting on a windowsill"`
- **`colors`** <span class="required-badge">required</span>
  - **Type:** `object[]`
  - **Description:** Dominant colors extracted from the image
- **`nsfw_score`** <span class="required-badge">required</span>
  - **Type:** `number`
  - **Description:** NSFW content score (0-1, higher = more likely NSFW)
  - **Example:** `0.02`
- **`nsfw_flagged`** <span class="required-badge">required</span>
  - **Type:** `boolean`
  - **Description:** Whether the image was flagged as NSFW
- **`model_version`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** AI model version used for analysis
  - **Example:** `"resnet-50"`
- **`processing_time_ms`** <span class="required-badge">required</span>
  - **Type:** `number`
  - **Description:** Time taken to process the image (milliseconds)
  - **Example:** `1250`
- **`created_at`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** When the analysis was created
  - **Example:** `"2025-11-22T10:30:00Z"`

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**403:** Forbidden - Insufficient permissions

**Response 403:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**404:** Not Found - Resource does not exist

**Response 404:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**503:** Service Unavailable - Service temporarily unavailable

**Response 503:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-post">POST</span> /images/{id}/ai/analyze {#post-images-id-ai-analyze}

Manually trigger AI classification, caption generation, and analysis for an image. Useful for testing or reprocessing.

**Parameters:**

- **`id`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image ID
  - **Example:** `img_abc123`

**Responses:**

**200:** AI analysis completed

**Response 200:**

- **`image_id`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image ID
  - **Example:** `"abc123def456"`
- **`labels`** <span class="required-badge">required</span>
  - **Type:** `string[]`
  - **Description:** Classification labels
  - **Example:** `["cat","animal","pet"]`
- **`label_scores`** <span class="required-badge">required</span>
  - **Type:** `number[]`
  - **Description:** Confidence scores for each label (0-1)
  - **Example:** `[0.95,0.87,0.82]`
- **`caption`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** AI-generated caption describing the image
  - **Example:** `"A fluffy orange cat sitting on a windowsill"`
- **`colors`** <span class="required-badge">required</span>
  - **Type:** `object[]`
  - **Description:** Dominant colors extracted from the image
- **`nsfw_score`** <span class="required-badge">required</span>
  - **Type:** `number`
  - **Description:** NSFW content score (0-1, higher = more likely NSFW)
  - **Example:** `0.02`
- **`nsfw_flagged`** <span class="required-badge">required</span>
  - **Type:** `boolean`
  - **Description:** Whether the image was flagged as NSFW
- **`model_version`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** AI model version used for analysis
  - **Example:** `"resnet-50"`
- **`processing_time_ms`** <span class="required-badge">required</span>
  - **Type:** `number`
  - **Description:** Time taken to process the image (milliseconds)
  - **Example:** `1250`
- **`created_at`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** When the analysis was created
  - **Example:** `"2025-11-22T10:30:00Z"`

**400:** Bad Request - Invalid input or validation error

**Response 400:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**403:** Forbidden - Insufficient permissions

**Response 403:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**404:** Not Found - Resource does not exist

**Response 404:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**503:** Service Unavailable - Service temporarily unavailable

**Response 503:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-post">POST</span> /images/{id}/replace {#post-images-id-replace}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Replace an existing image file with a new one while preserving the image ID, filename, and album. Optionally update metadata (tags, alt text, visibility). Existing variants will be deleted and regenerated. Returns a signed upload URL for the new file. Returns 401 if unauthorized or 404 if not found.

**Parameters:**

- **`id`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image ID
  - **Example:** `img_abc123`

**Request Body:**

- **`content_type`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** MIME type of the new file - we'll detect it if you don't provide it
  - **Example:** `"image/jpeg"`
- **`size_bytes`** <span class="optional-badge">optional</span>
  - **Type:** `integer`
  - **Description:** New file size in bytes - max 100MB
  - **Example:** `1048576`
- **`width`** <span class="optional-badge">optional</span>
  - **Type:** `integer`
  - **Description:** Width in pixels of the new file
  - **Example:** `1920`
- **`height`** <span class="optional-badge">optional</span>
  - **Type:** `integer`
  - **Description:** Height in pixels of the new file
  - **Example:** `1080`
- **`tags`** <span class="optional-badge">optional</span>
  - **Type:** `string[]`
  - **Description:** Update tags when replacing
  - **Example:** `["nature","sunset","beach"]`
- **`alt`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Update alt text when replacing
  - **Example:** `"A stunning sunset over the Pacific Ocean"`
- **`nsfw`** <span class="optional-badge">optional</span>
  - **Type:** `boolean`
  - **Description:** Update NSFW flag when replacing
- **`license`** <span class="optional-badge">optional</span>
  - **Type:** `any`
  - **Description:** Update license when replacing
  - **Example:** `"cc-by"`
- **`visibility`** <span class="optional-badge">optional</span>
  - **Type:** `"public" | "private" | "unlisted"`
  - **Description:** Update visibility when replacing
  - **Example:** `"public"`
- **`expiration`** <span class="optional-badge">optional</span>
  - **Type:** `"forever" | "1hour" | "1day" | "1week" | "1month" | "1year"`
  - **Description:** Update expiration when replacing, counted from now
  - **Example:** `"1month"`

**Responses:**

**200:** Image ready for replacement with upload URL

**Response 200:**

- **`id`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Unique image identifier
  - **Example:** `"img_abc123"`
- **`owner`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Owner email address
  - **Example:** `"user@example.com"`
- **`filename`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image filename with extension
  - **Example:** `"sunset.jpg"`
- **`album`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Album slug this image belongs to
  - **Example:** `"vacation-2024"`
- **`tags`** <span class="required-badge">required</span>
  - **Type:** `string[]`
  - **Description:** Tags associated with this image
  - **Example:** `["nature","sunset","beach"]`
- **`urls`** <span class="required-badge">required</span>
  - **Type:** `object`
  - **Description:** Image URLs for different variants
- **`upload`** <span class="required-badge">required</span>
  - **Type:** `object`
  - **Description:** Upload details (only present immediately after image creation)
- **`info`** <span class="required-badge">required</span>
  - **Type:** `object`
  - **Description:** Image file information
- **`status`** <span class="required-badge">required</span>
  - **Type:** `object`
  - **Description:** Image status information
- **`alt`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Alt text for accessibility
  - **Example:** `"A beautiful sunset over the ocean"`
- **`nsfw`** <span class="required-badge">required</span>
  - **Type:** `boolean`
  - **Description:** Whether image contains NSFW content
- **`license`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image license type
  - **Example:** `"cc-by"`
- **`visibility`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image visibility setting
  - **Example:** `"public"`
- **`expiration_date`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Auto-delete expiration date (null for permanent)
- **`is_private`** <span class="required-badge">required</span>
  - **Type:** `boolean`
  - **Description:** Whether image requires authentication to view
- **`is_favourited`** <span class="required-badge">required</span>
  - **Type:** `boolean`
  - **Description:** Whether the current user has favourited this image
- **`created_at`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image creation timestamp
  - **Example:** `"2025-11-10T22:00:00.000Z"`
- **`updated_at`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Last update timestamp
  - **Example:** `"2025-11-10T22:00:00.000Z"`

**400:** Bad Request - Invalid input or validation error

**Response 400:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**403:** Forbidden - Insufficient permissions

**Response 403:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**404:** Not Found - Resource does not exist

**Response 404:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-post">POST</span> /images/{id}/token {#post-images-id-token}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Generate a time-limited access token for an encrypted image. Returns 400 if image is not encrypted.

**Parameters:**

- **`id`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image ID
  - **Example:** `abc123`

**Request Body:**

- **`variant`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Variant to generate token for (default: original)
  - **Example:** `"thumbnail"`
  - **Default:** `"original"`
- **`expires_in`** <span class="optional-badge">optional</span>
  - **Type:** `integer`
  - **Description:** Token lifetime in seconds (min: 5min, max: 7 days, default: 1 hour)
  - **Example:** `3600`
  - **Default:** `3600`

**Responses:**

**200:** Access token generated successfully

**400:** Image not encrypted or invalid parameters

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**403:** Forbidden - Insufficient permissions

**Response 403:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**404:** Not Found - Resource does not exist

**Response 404:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

### Albums

Albums let you organise your images into folders. They relate to physical directories on-disk in the bucket, but can also have custom metadata and settings.

#### <span class="method-badge method-get">GET</span> /albums {#get-albums}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Returns a list of all albums for the authenticated user. Returns 401 if unauthorized.

**Responses:**

**200:** List of albums retrieved successfully

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-post">POST</span> /albums {#post-albums}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Creates a new album for organizing images. Album slugs must be unique and contain only lowercase letters, numbers, and hyphens. Returns 400 for validation errors, 401 if unauthorized, or 409 if album already exists.

**Request Body:**

- **`album`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Slug for the album - lowercase letters, numbers, hyphens
  - **Example:** `"vacation-2024"`
- **`title`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Display name for the album
  - **Example:** `"Summer Vacation 2024"`
- **`description`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** What this album is about
  - **Example:** `"Photos from our summer vacation to Hawaii"`
- **`permission`** <span class="optional-badge">optional</span>
  - **Type:** `"public" | "private"`
  - **Description:** Public profile permission - public or private. Defaults to private
  - **Example:** `"private"`

**Responses:**

**201:** Album created successfully

**Response 201:**

- **`album`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Album slug (unique identifier)
  - **Example:** `"vacation-2024"`
- **`title`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable album title
  - **Example:** `"Summer Vacation 2024"`
- **`description`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Album description
  - **Example:** `"Photos from our summer vacation"`
- **`count`** <span class="required-badge">required</span>
  - **Type:** `integer`
  - **Description:** Number of images in this album
  - **Example:** `42`
- **`created_at`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Album creation timestamp
  - **Example:** `"2025-11-10T22:00:00.000Z"`
- **`updated_at`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Last update timestamp
  - **Example:** `"2025-11-10T22:00:00.000Z"`
- **`cover_url`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** URL of album cover image (if set)
  - **Example:** `"https://cdn.pixelflare.cc/user/vacation/cover.jpg/thumb"`
- **`color`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Palette colour name used for the album icon (if set)
  - **Example:** `"blue"`
- **`is_favourited`** <span class="optional-badge">optional</span>
  - **Type:** `boolean`
  - **Description:** Whether the album is favourited, favourites are listed first
  - **Example:** `true`

**400:** Bad Request - Invalid input or validation error

**Response 400:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**409:** Conflict - Resource already exists

**Response 409:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-get">GET</span> /albums/{album} {#get-albums-album}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Returns details about a specific album, including image count. Returns 401 if unauthorized or 404 if album not found.

**Parameters:**

- **`album`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Album slug
  - **Example:** `vacation-2024`

**Responses:**

**200:** Album details retrieved successfully

**Response 200:**

- **`album`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Album slug (unique identifier)
  - **Example:** `"vacation-2024"`
- **`title`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable album title
  - **Example:** `"Summer Vacation 2024"`
- **`description`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Album description
  - **Example:** `"Photos from our summer vacation"`
- **`count`** <span class="required-badge">required</span>
  - **Type:** `integer`
  - **Description:** Number of images in this album
  - **Example:** `42`
- **`created_at`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Album creation timestamp
  - **Example:** `"2025-11-10T22:00:00.000Z"`
- **`updated_at`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Last update timestamp
  - **Example:** `"2025-11-10T22:00:00.000Z"`
- **`cover_url`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** URL of album cover image (if set)
  - **Example:** `"https://cdn.pixelflare.cc/user/vacation/cover.jpg/thumb"`
- **`color`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Palette colour name used for the album icon (if set)
  - **Example:** `"blue"`
- **`is_favourited`** <span class="optional-badge">optional</span>
  - **Type:** `boolean`
  - **Description:** Whether the album is favourited, favourites are listed first
  - **Example:** `true`

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**404:** Not Found - Resource does not exist

**Response 404:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-patch">PATCH</span> /albums/{album} {#patch-albums-album}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Updates an album's title or description. The album slug cannot be changed. Returns 400 for validation errors, 401 if unauthorized, or 404 if album not found.

**Parameters:**

- **`album`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Album slug
  - **Example:** `vacation-2024`

**Request Body:**

- **`title`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** New name for the album
  - **Example:** `"Updated Vacation Photos"`
- **`description`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** New description
  - **Example:** `"Updated description"`
- **`permission`** <span class="optional-badge">optional</span>
  - **Type:** `"public" | "private"`
  - **Description:** Change public profile permission
  - **Example:** `"public"`
- **`color`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Palette colour name for the album icon, null to clear
  - **Example:** `"blue"`
- **`is_favourited`** <span class="optional-badge">optional</span>
  - **Type:** `boolean`
  - **Description:** Whether the album is favourited, favourites are listed first
  - **Example:** `true`

**Responses:**

**200:** Album updated successfully

**Response 200:**

- **`album`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Album slug (unique identifier)
  - **Example:** `"vacation-2024"`
- **`title`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable album title
  - **Example:** `"Summer Vacation 2024"`
- **`description`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Album description
  - **Example:** `"Photos from our summer vacation"`
- **`count`** <span class="required-badge">required</span>
  - **Type:** `integer`
  - **Description:** Number of images in this album
  - **Example:** `42`
- **`created_at`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Album creation timestamp
  - **Example:** `"2025-11-10T22:00:00.000Z"`
- **`updated_at`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Last update timestamp
  - **Example:** `"2025-11-10T22:00:00.000Z"`
- **`cover_url`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** URL of album cover image (if set)
  - **Example:** `"https://cdn.pixelflare.cc/user/vacation/cover.jpg/thumb"`
- **`color`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Palette colour name used for the album icon (if set)
  - **Example:** `"blue"`
- **`is_favourited`** <span class="optional-badge">optional</span>
  - **Type:** `boolean`
  - **Description:** Whether the album is favourited, favourites are listed first
  - **Example:** `true`

**400:** Bad Request - Invalid input or validation error

**Response 400:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**404:** Not Found - Resource does not exist

**Response 404:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-delete">DELETE</span> /albums/{album} {#delete-albums-album}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Permanently deletes an album. This does not delete the images in the album, they will be moved to the default "images" album. Returns 401 if unauthorized or 404 if album not found.

**Parameters:**

- **`album`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Album slug
  - **Example:** `vacation-2024`

**Responses:**

**204:** Album deleted successfully

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**404:** Not Found - Resource does not exist

**Response 404:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

### Tags

Images can have zero or more tags, to make searching and organisation easier. The tags endpoint let you fetch, create, edit and delete tags, but won't affect the images themselves.

#### <span class="method-badge method-get">GET</span> /tags {#get-tags}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Returns a list of all tags for the authenticated user, sorted by usage count (descending). Returns 401 if unauthorized.

**Responses:**

**200:** List of tags retrieved successfully

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-post">POST</span> /tags {#post-tags}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Creates a new tag for organizing images. Tag names are automatically normalized to lowercase slugs. Returns 400 for validation errors, 401 if unauthorized, or 409 if tag already exists.

**Request Body:**

- **`tag`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Tag name - I'll convert it to lowercase
  - **Example:** `"nature"`
- **`description`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** What this tag means
  - **Example:** `"Photos of natural landscapes and wildlife"`
- **`color`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Colour for this tag - uses Tailwind colour names
  - **Example:** `"red"`

**Responses:**

**201:** Tag created successfully

**Response 201:**

- **`tag`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Tag slug (unique identifier)
  - **Example:** `"nature"`
- **`description`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Tag description
  - **Example:** `"Photos of natural landscapes and wildlife"`
- **`color`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Tag color in hex format
  - **Example:** `"#22c55e"`
- **`count`** <span class="required-badge">required</span>
  - **Type:** `integer`
  - **Description:** Number of images with this tag
  - **Example:** `156`
- **`created_at`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Tag creation timestamp
  - **Example:** `"2025-11-10T22:00:00.000Z"`
- **`updated_at`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Last update timestamp
  - **Example:** `"2025-11-10T22:00:00.000Z"`

**400:** Bad Request - Invalid input or validation error

**Response 400:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**409:** Conflict - Resource already exists

**Response 409:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-get">GET</span> /tags/{tag} {#get-tags-tag}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Returns details about a specific tag, including usage count. Returns 401 if unauthorized or 404 if tag not found.

**Parameters:**

- **`tag`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Tag slug
  - **Example:** `nature`

**Responses:**

**200:** Tag details retrieved successfully

**Response 200:**

- **`tag`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Tag slug (unique identifier)
  - **Example:** `"nature"`
- **`description`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Tag description
  - **Example:** `"Photos of natural landscapes and wildlife"`
- **`color`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Tag color in hex format
  - **Example:** `"#22c55e"`
- **`count`** <span class="required-badge">required</span>
  - **Type:** `integer`
  - **Description:** Number of images with this tag
  - **Example:** `156`
- **`created_at`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Tag creation timestamp
  - **Example:** `"2025-11-10T22:00:00.000Z"`
- **`updated_at`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Last update timestamp
  - **Example:** `"2025-11-10T22:00:00.000Z"`

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**404:** Not Found - Resource does not exist

**Response 404:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-patch">PATCH</span> /tags/{tag} {#patch-tags-tag}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Updates a tag's description or other metadata. The tag slug cannot be changed. Returns 400 for validation errors, 401 if unauthorized, or 404 if tag not found.

**Parameters:**

- **`tag`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Tag slug
  - **Example:** `nature`

**Request Body:**

- **`description`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** New description for this tag
  - **Example:** `"Updated tag description"`
- **`color`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** New colour - use Tailwind colour names
  - **Example:** `"pink"`

**Responses:**

**200:** Tag updated successfully

**Response 200:**

- **`tag`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Tag slug (unique identifier)
  - **Example:** `"nature"`
- **`description`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Tag description
  - **Example:** `"Photos of natural landscapes and wildlife"`
- **`color`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Tag color in hex format
  - **Example:** `"#22c55e"`
- **`count`** <span class="required-badge">required</span>
  - **Type:** `integer`
  - **Description:** Number of images with this tag
  - **Example:** `156`
- **`created_at`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Tag creation timestamp
  - **Example:** `"2025-11-10T22:00:00.000Z"`
- **`updated_at`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Last update timestamp
  - **Example:** `"2025-11-10T22:00:00.000Z"`

**400:** Bad Request - Invalid input or validation error

**Response 400:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**404:** Not Found - Resource does not exist

**Response 404:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-delete">DELETE</span> /tags/{tag} {#delete-tags-tag}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Permanently deletes a tag. This does not delete the images associated with this tag, only the tag association. Returns 401 if unauthorized or 404 if tag not found.

**Parameters:**

- **`tag`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Tag slug
  - **Example:** `nature`

**Responses:**

**200:** Tag deleted successfully

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**404:** Not Found - Resource does not exist

**Response 404:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

### Favourites

Mark and retrieve your favorite images for quick access and (where supported) offline viewing.

#### <span class="method-badge method-post">POST</span> /images/{id}/favourite {#post-images-id-favourite}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Marks an image as favourited. Returns 401 if unauthorized or 404 if image not found.

**Parameters:**

- **`id`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image ID
  - **Example:** `img_abc123`

**Responses:**

**200:** Image added to favourites successfully

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**404:** Not Found - Resource does not exist

**Response 404:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-delete">DELETE</span> /images/{id}/favourite {#delete-images-id-favourite}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Removes the favourite mark from an image. Returns 401 if unauthorized.

**Parameters:**

- **`id`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image ID
  - **Example:** `img_abc123`

**Responses:**

**200:** Image removed from favourites successfully

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**404:** Not Found - Resource does not exist

**Response 404:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-get">GET</span> /favourites {#get-favourites}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Returns a paginated list of all favourited images for the authenticated user. Returns 401 if unauthorized.

**Parameters:**

- **`limit`** (query) <span class="optional-badge">optional</span>
  - **Type:** `integer`
  - **Description:** Number of items per page
  - **Example:** `10`
  - **Default:** `10`
- **`cursor`** (query) <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Pagination cursor from previous response
  - **Example:** `img_xyz789`

**Responses:**

**200:** Favourited images retrieved successfully

**Response 200:**

- **`data`** <span class="required-badge">required</span>
  - **Type:** `any[]`
  - **Description:** Array of items in this page
- **`next_cursor`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Cursor for next page (null if no more pages)
  - **Example:** `"img_xyz789"`

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

### Analytics

Track CDN usage, bandwidth consumption, and image performance metrics with detailed breakdowns.

#### <span class="method-badge method-get">GET</span> /analytics/usage {#get-analytics-usage}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Returns overall usage statistics for the authenticated user including storage, bandwidth, and request counts. Returns 401 if unauthorized.

**Parameters:**

- **`days`** (query) <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Number of days to include in statistics (default: 30, max: 90, or 10000 in simple mode)
  - **Example:** `30`
- **`offset`** (query) <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Number of days to offset the period (default: 0). Use offset=30 for previous 30-day period.
  - **Example:** `0`
- **`simple`** (query) <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Simple mode returns only daily data arrays (by_day) without country, referrer, or variant breakdowns. Allows much larger time ranges for efficient calendar heatmap rendering.
  - **Example:** `false`
- **`include`** (query) <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Comma-separated list of breakdown sections to include: variant, format, country, referrer. When omitted, all breakdowns are included. When set to empty string, only base daily data is returned.
  - **Example:** `country,referrer`

**Responses:**

**200:** Usage statistics retrieved successfully

**Response 200:**

- **`enabled`** <span class="required-badge">required</span>
  - **Type:** `boolean`
  - **Description:** Whether analytics is enabled for this account
  - **Example:** `true`
- **`period`** <span class="required-badge">required</span>
  - **Type:** `object`
  - **Description:** Time period for the statistics
- **`storage`** <span class="required-badge">required</span>
  - **Type:** `object`
  - **Description:** Storage usage statistics
- **`bandwidth`** <span class="required-badge">required</span>
  - **Type:** `object`
  - **Description:** Bandwidth usage statistics
- **`requests`** <span class="required-badge">required</span>
  - **Type:** `object`
  - **Description:** Request count statistics

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-get">GET</span> /analytics/images/{id} {#get-analytics-images-id}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Returns detailed consumption statistics for one or more images. Supports comma-separated IDs for batch requests (e.g., /analytics/images/:id1,:id2,:id3). Returns single object for one ID, array for multiple IDs. Returns 401 if unauthorized, 403 if not owned by user, or 404 if image not found (single ID only).

**Parameters:**

- **`id`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image ID or comma-separated IDs (e.g., id1,id2,id3)
  - **Example:** `img_abc123`
- **`days`** (query) <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Number of days to include in statistics (default: 30, max: 90)
  - **Example:** `30`
- **`offset`** (query) <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Number of days to offset the period (default: 0)
  - **Example:** `0`
- **`fields`** (query) <span class="optional-badge">optional</span>
  - **Type:** `"summary" | "standard"`
  - **Description:** Response detail level. "summary" returns only totals (single query, much faster for batch). "standard" returns full breakdowns (default).
  - **Example:** `standard`

**Responses:**

**200:** Image statistics retrieved successfully

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**403:** Forbidden - Insufficient permissions

**Response 403:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**404:** Not Found - Resource does not exist

**Response 404:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-get">GET</span> /analytics/flows {#get-analytics-flows}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Returns image request flows data for Sankey diagram visualization, showing top images by request count with album and variant breakdown. Returns 401 if unauthorized.

**Parameters:**

- **`days`** (query) <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Number of days to include in statistics (default: 30, max: 90)
  - **Example:** `30`
- **`offset`** (query) <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Number of days to offset the period (default: 0)
  - **Example:** `0`
- **`limit`** (query) <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Maximum number of flow records to return (default: 10, max: 200)
  - **Example:** `10`

**Responses:**

**200:** Image flows retrieved successfully

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-get">GET</span> /analytics/referrers/timeline {#get-analytics-referrers-timeline}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Returns daily request and bandwidth counts for the top N referrer domains over the specified period, or for a single domain when host is given. Referrers are grouped by domain for cleaner visualization. Useful for tracking referrer trends. Returns 401 if unauthorized.

**Parameters:**

- **`days`** (query) <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Number of days to include in statistics (default: 30, max: 90)
  - **Example:** `30`
- **`offset`** (query) <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Number of days to offset the period (default: 0)
  - **Example:** `0`
- **`top`** (query) <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Number of top referrer domains to include (default: 10, max: 20)
  - **Example:** `10`
- **`host`** (query) <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Only return this referrer domain, without www. Use Direct for requests with no referrer.
  - **Example:** `example.com`

**Responses:**

**200:** Referrer timeline retrieved successfully

**400:** Bad Request - Invalid input or validation error

**Response 400:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-get">GET</span> /analytics/countries/timeline {#get-analytics-countries-timeline}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Returns daily request and bandwidth counts for the top N countries over the specified period, or for a single country when country is given. Useful for tracking geographic traffic trends. Returns 401 if unauthorized.

**Parameters:**

- **`days`** (query) <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Number of days to include in statistics (default: 30, max: 90)
  - **Example:** `30`
- **`offset`** (query) <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Number of days to offset the period (default: 0)
  - **Example:** `0`
- **`top`** (query) <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Number of top countries to include (default: 10, max: 20)
  - **Example:** `10`
- **`country`** (query) <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Only return this country, as an ISO 3166-1 alpha-2 code (XX for unknown, T1 for Tor)
  - **Example:** `GB`

**Responses:**

**200:** Country timeline retrieved successfully

**400:** Bad Request - Invalid input or validation error

**Response 400:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-get">GET</span> /analytics/usage-limits {#get-analytics-usage-limits}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Returns current usage and limit information for the authenticated user. Shows quota status and plan tier. Returns 401 if unauthorized.

**Responses:**

**200:** Usage limit information retrieved successfully

**Response 200:**

- **`enabled`** <span class="required-badge">required</span>
  - **Type:** `boolean`
  - **Description:** Whether usage limits are enabled
  - **Example:** `true`
- **`current`** <span class="required-badge">required</span>
  - **Type:** `integer`
  - **Description:** Current number of images uploaded
  - **Example:** `245`
- **`limit`** <span class="required-badge">required</span>
  - **Type:** `integer`
  - **Description:** Maximum images allowed for user plan (null = unlimited)
  - **Example:** `1000`
- **`percentage`** <span class="required-badge">required</span>
  - **Type:** `number`
  - **Description:** Usage percentage (0-100+)
  - **Example:** `24.5`
- **`plan`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** User plan tier (free, starter, pro, unlimited)
  - **Example:** `"free"`
- **`grace_percentage`** <span class="required-badge">required</span>
  - **Type:** `number`
  - **Description:** Grace buffer percentage over limit
  - **Example:** `1`

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

### Audit Logs

View audit logs of all API actions and mutations. Track who did what, when, and from where.

#### <span class="method-badge method-get">GET</span> /audit-logs {#get-audit-logs}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Returns a paginated list of audit log entries with optional filtering by action, resource type, status, and date range. Returns 503 if audit logging is disabled.

**Parameters:**

- **`limit`** (query) <span class="optional-badge">optional</span>
  - **Type:** `integer`
  - **Description:** Number of logs to return (max 200)
  - **Example:** `10`
  - **Default:** `10`
- **`cursor`** (query) <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Pagination cursor from previous response
  - **Example:** `log_xyz789`
- **`action`** (query) <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Filter by action type
  - **Example:** `image.create`
- **`resource_type`** (query) <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Filter by resource type
  - **Example:** `image`
- **`status`** (query) <span class="optional-badge">optional</span>
  - **Type:** `"success" | "failed"`
  - **Description:** Filter by status
  - **Example:** `success`
- **`date_from`** (query) <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Filter logs from this date (YYYY-MM-DD)
  - **Example:** `2025-01-01`
- **`date_to`** (query) <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Filter logs up to this date (YYYY-MM-DD)
  - **Example:** `2025-12-31`

**Responses:**

**200:** List of audit logs retrieved successfully

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**503:** Service Unavailable - Service temporarily unavailable

**Response 503:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-get">GET</span> /audit-logs/stats {#get-audit-logs-stats}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Returns aggregated statistics about audit logs for the authenticated user. Returns 503 if audit logging is disabled.

**Parameters:**

- **`days`** (query) <span class="optional-badge">optional</span>
  - **Type:** `integer`
  - **Description:** Number of days to include in statistics (1-365)
  - **Example:** `30`
  - **Default:** `30`

**Responses:**

**200:** Audit log statistics retrieved successfully

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**503:** Service Unavailable - Service temporarily unavailable

**Response 503:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-get">GET</span> /audit-logs/timeline {#get-audit-logs-timeline}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Returns daily action counts grouped by action type for charting activity over time. Returns 503 if audit logging is disabled.

**Parameters:**

- **`days`** (query) <span class="optional-badge">optional</span>
  - **Type:** `integer`
  - **Description:** Number of days to include (1-365)
  - **Example:** `30`
  - **Default:** `30`

**Responses:**

**200:** Audit log timeline retrieved successfully

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**503:** Service Unavailable - Service temporarily unavailable

**Response 503:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-get">GET</span> /audit-logs/export {#get-audit-logs-export}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Exports audit logs matching the specified filters as a CSV file. Returns 503 if audit logging is disabled.

**Parameters:**

- **`action`** (query) <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Filter by action type
  - **Example:** `image.create`
- **`resource_type`** (query) <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Filter by resource type
  - **Example:** `image`
- **`status`** (query) <span class="optional-badge">optional</span>
  - **Type:** `"success" | "failed"`
  - **Description:** Filter by status
  - **Example:** `success`
- **`date_from`** (query) <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Filter logs from this date (YYYY-MM-DD)
  - **Example:** `2025-01-01`
- **`date_to`** (query) <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Filter logs up to this date (YYYY-MM-DD)
  - **Example:** `2025-12-31`

**Responses:**

**200:** CSV file generated successfully

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**503:** Service Unavailable - Service temporarily unavailable

**Response 503:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-get">GET</span> /audit-logs/status {#get-audit-logs-status}

Returns whether audit logging is enabled on this instance. No authentication required.

**Responses:**

**200:** Audit logging status retrieved successfully

---

### API Keys

Manage API keys for programmatic access. Supports scoped permissions and expiration.

[📖 Authentication Guide](https://pixelflare.cc/docs/api/authentication)

#### <span class="method-badge method-get">GET</span> /keys {#get-keys}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Returns a list of all API keys for the authenticated user. The key values are not returned (only shown on creation). Returns 401 if unauthorized.

**Responses:**

**200:** List of API keys retrieved successfully

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-post">POST</span> /keys {#post-keys}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Creates a new API key with specified scopes and optional expiration. The key value is only returned once on creation - store it securely! Returns 400 for validation errors or 401 if unauthorized.

**Request Body:**

- **`name`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Name to help you remember what this key is for
  - **Example:** `"CI/CD Pipeline Key"`
- **`scopes`** <span class="required-badge">required</span>
  - **Type:** `"read" | "write" | "delete"[]`
  - **Description:** What can this key do? Pick at least one
  - **Example:** `["read","write"]`
- **`expires_in_days`** <span class="optional-badge">optional</span>
  - **Type:** `integer`
  - **Description:** Days until expiry - max 365
  - **Example:** `90`
- **`allowed_ips`** <span class="optional-badge">optional</span>
  - **Type:** `string[]`
  - **Description:** Limit to specific IPs or CIDR ranges - leave empty to allow all
  - **Example:** `["192.168.1.1","10.0.0.0/24"]`

**Responses:**

**201:** API key created successfully

**Response 201:**

- **`key_id`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Unique key identifier
  - **Example:** `"key_abc123"`
- **`key`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** API key value (only present on creation, store securely!)
  - **Example:** `"pxf_1234567890abcdef1234567890abcdef"`
- **`scopes`** <span class="required-badge">required</span>
  - **Type:** `string[]`
  - **Description:** Permissions granted to this API key
  - **Example:** `["read","write"]`
- **`name`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable key name
  - **Example:** `"CI/CD Pipeline Key"`
- **`expires_at`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Key expiration timestamp (null for no expiration)
  - **Example:** `"2026-11-10T22:00:00.000Z"`
- **`last_used_at`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Last time this key was used
  - **Example:** `"2025-11-10T21:00:00.000Z"`
- **`revoked_at`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Key revocation timestamp (null if active)
- **`created_at`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Key creation timestamp
  - **Example:** `"2025-11-10T22:00:00.000Z"`
- **`allowed_ips`** <span class="required-badge">required</span>
  - **Type:** `string[]`
  - **Description:** IP addresses or CIDR ranges allowed to use this key (null allows all)
  - **Example:** `["192.168.1.1","10.0.0.0/24"]`

**400:** Bad Request - Invalid input or validation error

**Response 400:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-delete">DELETE</span> /keys/{keyId} {#delete-keys-keyid}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Permanently revokes an API key. The key will no longer be able to authenticate. Returns 401 if unauthorized or 404 if key not found.

**Parameters:**

- **`keyId`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** API key ID
  - **Example:** `key_abc123`

**Responses:**

**204:** API key revoked successfully

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**404:** Not Found - Resource does not exist

**Response 404:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

### Backup

Configure S3 backup for redundancy. Supports automatic sync and encryption.

#### <span class="method-badge method-get">GET</span> /backup/config {#get-backup-config}

Retrieve the current S3 backup configuration for the authenticated user

**Responses:**

**200:** Backup configuration retrieved successfully

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**404:** Not Found - Resource does not exist

**Response 404:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-post">POST</span> /backup/config {#post-backup-config}

Configure S3-compatible storage for automated image backups

**Request Body:**

- **`enabled`** <span class="required-badge">required</span>
  - **Type:** `boolean`
  - **Description:**
- **`s3_endpoint`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:**
- **`s3_region`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:**
- **`s3_bucket`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:**
- **`s3_path_prefix`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:**
- **`s3_access_key_id`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:**
- **`s3_secret_access_key`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:**

**Responses:**

**200:** Backup configuration updated successfully

**201:** Backup configuration created successfully

**400:** Bad Request - Invalid input or validation error

**Response 400:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-patch">PATCH</span> /backup/config {#patch-backup-config}

Partially update S3 backup configuration fields

**Request Body:**

- **`enabled`** <span class="optional-badge">optional</span>
  - **Type:** `boolean`
  - **Description:**
- **`s3_endpoint`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:**
- **`s3_region`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:**
- **`s3_bucket`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:**
- **`s3_path_prefix`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:**
- **`s3_access_key_id`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:**
- **`s3_secret_access_key`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:**

**Responses:**

**200:** Backup configuration updated successfully

**400:** Bad Request - Invalid input or validation error

**Response 400:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**404:** Not Found - Resource does not exist

**Response 404:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-delete">DELETE</span> /backup/config {#delete-backup-config}

Remove S3 backup configuration and encrypted credentials

**Responses:**

**204:** Backup configuration deleted successfully

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**404:** Not Found - Resource does not exist

**Response 404:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-post">POST</span> /backup/test {#post-backup-test}

Validate S3 credentials and bucket access

**Responses:**

**200:** Connection test completed

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**404:** Not Found - Resource does not exist

**Response 404:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-post">POST</span> /backup/sync {#post-backup-sync}

Manually trigger backup sync for pending images

**Responses:**

**202:** Backup sync queued successfully

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**404:** Not Found - Resource does not exist

**Response 404:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-get">GET</span> /backup/stats {#get-backup-stats}

Retrieve backup sync statistics and status counts

**Responses:**

**200:** Backup statistics retrieved successfully

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

### Settings

Manage user preferences including theme, language, accessibility options, and default upload settings.

#### <span class="method-badge method-get">GET</span> /settings {#get-settings}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Returns user preferences for appearance, accessibility, and upload defaults. Returns default values for new users.

**Responses:**

**200:** Settings retrieved successfully

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-patch">PATCH</span> /settings {#patch-settings}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Partially update user settings. Only provided fields will be updated. Returns merged settings with defaults.

**Request Body:**

- **`theme`** <span class="optional-badge">optional</span>
  - **Type:** `"auto" | "light" | "dark" | "dracula" | "night" | "winter" | "synthwave" | "valentine" | "aqua" | "lofi" | "dim" | "pastel" | "business" | "nord" | "sunset" | "fantasy" | "cupcake" | "emerald"`
  - **Description:**
- **`language`** <span class="optional-badge">optional</span>
  - **Type:** `"en" | "es" | "fr" | "zh" | "hi" | "ar" | "pt" | "de" | "id" | "ru" | "ko" | "it"`
  - **Description:**
- **`accessibility`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:**
- **`upload`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:**
- **`image_view_mode`** <span class="optional-badge">optional</span>
  - **Type:** `"regular" | "expanded"`
  - **Description:**
- **`embed_url_format`** <span class="optional-badge">optional</span>
  - **Type:** `"full" | "short"`
  - **Description:**
- **`embed_use_custom_domain`** <span class="optional-badge">optional</span>
  - **Type:** `boolean`
  - **Description:**
- **`embed_enabled_formats`** <span class="optional-badge">optional</span>
  - **Type:** `string[]`
  - **Description:**
- **`saved_custom_variant`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:**
- **`delete_variant_id`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:**
- **`update_variant`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:**

**Responses:**

**200:** Settings updated successfully

**400:** Bad Request - Invalid input or validation error

**Response 400:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

### Custom Domains

Configure custom subdomains for serving images from your own domain (e.g., cdn.yourdomain.com).

#### <span class="method-badge method-get">GET</span> /custom-domain {#get-custom-domain}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Returns the custom domain configuration for the authenticated user. Returns 404 if no custom domain is configured.

**Responses:**

**200:** Custom domain retrieved successfully

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**404:** No custom domain configured

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-post">POST</span> /custom-domain {#post-custom-domain}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Configures a custom subdomain for serving images. Only one domain per user is allowed. If a domain already exists, it will be replaced. The domain must be verified via DNS (CNAME or TXT record) before it becomes active.

**Request Body:**

- **`hostname`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** The custom subdomain (e.g., cdn.example.com). Root domains are not supported.

**Responses:**

**200:** Custom domain updated successfully

**201:** Custom domain created successfully

**400:** Bad Request - Invalid input or validation error

**Response 400:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**409:** Hostname already in use by another user

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**503:** Custom domains feature is not enabled

---

#### <span class="method-badge method-delete">DELETE</span> /custom-domain {#delete-custom-domain}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Removes the custom domain configuration for the authenticated user. The domain will be immediately removed from Cloudflare and the cache will be invalidated.

**Responses:**

**204:** Custom domain deleted successfully

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**404:** No custom domain configured

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-post">POST</span> /custom-domain/verify {#post-custom-domain-verify}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Manually triggers a verification check for the custom domain. Queries Cloudflare API to check if DNS records are correctly configured.

**Responses:**

**200:** Verification check completed

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**404:** No custom domain configured

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

### Webhooks

Configure webhooks to receive real-time HTTP notifications when events occur (e.g., image uploaded, album created). Includes HMAC-SHA256 signatures for security.

[📖 Webhook Guide](https://pixelflare.cc/docs/webhooks)

#### <span class="method-badge method-post">POST</span> /webhooks {#post-webhooks}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Create a new webhook to receive HTTP POST notifications when events occur. Maximum 10 webhooks per user.

**Request Body:**

- **`url`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** HTTPS URL to receive webhook POST requests
  - **Example:** `"https://example.com/webhooks/pixelflare"`
- **`events`** <span class="required-badge">required</span>
  - **Type:** `"image.uploaded" | "image.updated" | "image.deleted" | "image.permanently_deleted" | "image.restored" | "album.created" | "album.updated" | "album.deleted"[]`
  - **Description:** Array of events to subscribe to
  - **Example:** `["image.uploaded","image.deleted"]`
- **`description`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Optional description for this webhook
  - **Example:** `"Production webhook for image events"`

**Responses:**

**201:** Webhook created successfully (secret only returned once)

**400:** Bad Request - Invalid input or validation error

**Response 400:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-get">GET</span> /webhooks {#get-webhooks}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Get all webhooks for the authenticated user

**Responses:**

**200:** List of webhooks (secrets not included)

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-get">GET</span> /webhooks/{id} {#get-webhooks-id}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Get details of a specific webhook

**Parameters:**

- **`id`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:**
  - **Example:** `wh_abc123`

**Responses:**

**200:** Webhook details (secret not included)

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**404:** Not Found - Resource does not exist

**Response 404:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-patch">PATCH</span> /webhooks/{id} {#patch-webhooks-id}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Update webhook URL, events, description, or enabled status

**Parameters:**

- **`id`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:**
  - **Example:** `wh_abc123`

**Request Body:**

- **`url`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:**
  - **Example:** `"https://example.com/webhooks/pixelflare-v2"`
- **`events`** <span class="optional-badge">optional</span>
  - **Type:** `"image.uploaded" | "image.updated" | "image.deleted" | "image.permanently_deleted" | "image.restored" | "album.created" | "album.updated" | "album.deleted"[]`
  - **Description:**
  - **Example:** `["image.uploaded"]`
- **`description`** <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:**
  - **Example:** `"Updated webhook description"`
- **`enabled`** <span class="optional-badge">optional</span>
  - **Type:** `boolean`
  - **Description:**
  - **Example:** `true`

**Responses:**

**200:** Webhook updated successfully

**400:** Bad Request - Invalid input or validation error

**Response 400:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**404:** Not Found - Resource does not exist

**Response 404:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-delete">DELETE</span> /webhooks/{id} {#delete-webhooks-id}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Permanently delete a webhook

**Parameters:**

- **`id`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:**
  - **Example:** `wh_abc123`

**Responses:**

**204:** Webhook deleted successfully

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**404:** Not Found - Resource does not exist

**Response 404:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-post">POST</span> /webhooks/{id}/test {#post-webhooks-id-test}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Send a test event to verify webhook is configured correctly

**Parameters:**

- **`id`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:**
  - **Example:** `wh_abc123`

**Responses:**

**200:** Test result

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**404:** Not Found - Resource does not exist

**Response 404:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-get">GET</span> /webhooks/{id}/deliveries {#get-webhooks-id-deliveries}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Get recent delivery attempts for a webhook (last 100)

**Parameters:**

- **`id`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:**
  - **Example:** `wh_abc123`

**Responses:**

**200:** List of recent deliveries

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**404:** Not Found - Resource does not exist

**Response 404:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

### Status

Check API health, service status, and system information.

#### <span class="method-badge method-get">GET</span> /status {#get-status}

Returns public system status including dependency health, feature availability, and app version. No authentication required. Use this endpoint for monitoring and health checks.

**Responses:**

**200:** System status retrieved successfully

**Response 200:**

- **`status`** <span class="required-badge">required</span>
  - **Type:** `"ok" | "degraded" | "error"`
  - **Description:** Overall system status: ok (all dependencies healthy), degraded (optional dependencies down), error (critical dependencies down)
  - **Example:** `"ok"`
- **`timestamp`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** ISO 8601 timestamp of status check
  - **Example:** `"2025-12-01T14:30:00.123Z"`
- **`app`** <span class="required-badge">required</span>
  - **Type:** `object`
  - **Description:** Application and build metadata
- **`features`** <span class="required-badge">required</span>
  - **Type:** `object`
  - **Description:** Available features and capabilities
- **`dependencies`** <span class="required-badge">required</span>
  - **Type:** `object`
  - **Description:** Health status of external dependencies

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-get">GET</span> /status/detailed {#get-status-detailed}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Returns detailed system status including migration version, resource counts, scheduled jobs, and binding information. Requires authentication. In production, sensitive details are redacted. In development, full binding IDs are shown.

**Responses:**

**200:** Detailed status retrieved successfully

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-get">GET</span> /status/stats {#get-status-stats}

Returns all-time platform statistics including total images, users, requests, and bandwidth. No authentication required. Cached for 1 hour.

**Responses:**

**200:** Global statistics

---

### MCP

Model Context Protocol endpoint, so AI assistants can manage your library with an API key.

[📖 MCP Guide](https://pixelflare.cc/docs/usage/mcp)

#### <span class="method-badge method-post">POST</span> /mcp {#post-mcp}

> [!WARNING] Authentication Required
> This endpoint requires authentication: Bearer

Model Context Protocol endpoint for AI assistants, over stateless Streamable HTTP. Requires an API key, and only lists the tools its scopes allow. Each tool call runs as the matching REST request. Returns 401 without an API key, 405 for anything but POST, 413 for bodies over 64 KB, or 415 for non - JSON bodies.

**Request Body:**

- **`jsonrpc`** <span class="required-badge">required</span>
  - **Type:** `"2.0"`
  - **Description:**
- **`id`** <span class="optional-badge">optional</span>
  - **Type:** `any`
  - **Description:**
- **`method`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:**
  - **Example:** `"tools/list"`
- **`params`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:**

**Responses:**

**200:** JSON-RPC response (older clients may get it as an SSE stream)

**202:** Notification accepted

**401:** Unauthorised - Authentication required

**Response 401:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

### Public Profiles

Public (unauthenticated) endpoints for viewing user profiles, albums, and images. No authentication required.

#### <span class="method-badge method-get">GET</span> /public/users/:owner {#get-public-users-owner}

Returns a user's public profile information and statistics. No authentication required.

**Parameters:**

- **`owner`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** User owner ID / username
  - **Example:** `alice`

**Responses:**

**200:** Public profile retrieved successfully

**404:** Not Found - Resource does not exist

**Response 404:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-get">GET</span> /public/users/:owner/albums {#get-public-users-owner-albums}

Returns a paginated list of public albums for a user. No authentication required.

**Parameters:**

- **`owner`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** User owner ID / username
  - **Example:** `alice`
- **`limit`** (query) <span class="optional-badge">optional</span>
  - **Type:** `integer`
  - **Description:** Number of items per page
  - **Example:** `10`
  - **Default:** `10`
- **`cursor`** (query) <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Pagination cursor from previous response
  - **Example:** `img_xyz789`

**Responses:**

**200:** Public albums list retrieved successfully

**Response 200:**

- **`data`** <span class="required-badge">required</span>
  - **Type:** `any[]`
  - **Description:** Array of items in this page
- **`next_cursor`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Cursor for next page (null if no more pages)
  - **Example:** `"img_xyz789"`

**404:** Not Found - Resource does not exist

**Response 404:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-get">GET</span> /public/users/:owner/albums/:slug {#get-public-users-owner-albums-slug}

Returns a public album with its images (filtered to public and inherit permissions). No authentication required.

**Parameters:**

- **`owner`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** User owner ID / username
  - **Example:** `alice`
- **`slug`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Album slug
  - **Example:** `vacation-2024`
- **`limit`** (query) <span class="optional-badge">optional</span>
  - **Type:** `integer`
  - **Description:** Number of items per page
  - **Example:** `10`
  - **Default:** `10`
- **`cursor`** (query) <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Pagination cursor from previous response
  - **Example:** `img_xyz789`

**Responses:**

**200:** Public album with images retrieved successfully

**404:** Not Found - Resource does not exist

**Response 404:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-get">GET</span> /public/users/:owner/images {#get-public-users-owner-images}

Returns paginated list of public images for a user (includes orphan images and images in private albums that are marked public). No authentication required.

**Parameters:**

- **`owner`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** User owner ID / username
  - **Example:** `alice`
- **`limit`** (query) <span class="optional-badge">optional</span>
  - **Type:** `integer`
  - **Description:** Number of items per page
  - **Example:** `10`
  - **Default:** `10`
- **`cursor`** (query) <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Pagination cursor from previous response
  - **Example:** `img_xyz789`

**Responses:**

**200:** Public images list retrieved successfully

**Response 200:**

- **`data`** <span class="required-badge">required</span>
  - **Type:** `any[]`
  - **Description:** Array of items in this page
- **`next_cursor`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Cursor for next page (null if no more pages)
  - **Example:** `"img_xyz789"`

**404:** Not Found - Resource does not exist

**Response 404:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

#### <span class="method-badge method-get">GET</span> /public/users/:owner/albums/:slug/images/:filename {#get-public-users-owner-albums-slug-images-filename}

Returns a single public image with album context and navigation (prev/next images). Works regardless of album permission - only checks if the image itself is public. No authentication required.

**Parameters:**

- **`owner`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** User owner ID / username
  - **Example:** `alice`
- **`slug`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Album slug
  - **Example:** `vacation-2024`
- **`filename`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image filename
  - **Example:** `beach-sunset.jpg`

**Responses:**

**200:** Public image retrieved successfully

**404:** Not Found - Resource does not exist

**Response 404:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**429:** Too Many Requests - Rate limit exceeded

**Response 429:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

**500:** Internal Server Error - Unexpected server error

**Response 500:**

- **`code`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Machine-readable error code
  - **Example:** `"VALIDATION_ERROR"`
- **`message`** <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Human-readable error message
  - **Example:** `"Request validation failed"`
- **`details`** <span class="optional-badge">optional</span>
  - **Type:** `object`
  - **Description:** Additional error details (field-specific validation errors)
  - **Example:** `{"filename":"Filename is required"}`

---

### Image Serving

Public CDN routes for accessing and serving images. These endpoints deliver your images globally via Cloudflare's edge network with automatic caching and image transformations.

[📖 CDN Usage Guide](https://pixelflare.cc/docs/cdn)

#### <span class="method-badge method-get">GET</span> /i/{id} {#get-i-id}

Serve an image using its short ID, with optional custom transformations.

**Path format:** `/i/{id}`

**Benefits:**

- Shorter URLs (6 characters instead of full path)
- Stable links (unaffected by renames/moves)
- Ideal for sharing and embedding
- Custom transformations via query parameters
- Format conversion via extension (e.g., .webp, .avif)

**Examples:**

```
https://pixelflare.cc/i/ab12xy
https://pixelflare.cc/i/ab12xy?w=400&h=300&fit=cover
https://pixelflare.cc/i/ab12xy.webp (format conversion)
https://pixelflare.cc/i/ab12xy.avif?w=800 (AVIF format + resize)
```

**Parameters:**

- **`id`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Short image ID (6 characters). Supports format conversion by appending extension (e.g., ab12xy → ab12xy.webp)
- **`w`** (query) <span class="optional-badge">optional</span>
  - **Type:** `integer`
  - **Description:** Width in pixels (1-4096)
- **`h`** (query) <span class="optional-badge">optional</span>
  - **Type:** `integer`
  - **Description:** Height in pixels (1-4096)
- **`fit`** (query) <span class="optional-badge">optional</span>
  - **Type:** `"scale-down" | "contain" | "cover" | "crop" | "pad" | "squeeze"`
  - **Description:** Resize fit mode
- **`q`** (query) <span class="optional-badge">optional</span>
  - **Type:** `integer`
  - **Description:** Quality (1-100)
- **`f`** (query) <span class="optional-badge">optional</span>
  - **Type:** `"auto" | "avif" | "webp" | "jpeg" | "baseline-jpeg" | "png"`
  - **Description:** Output format
- **`g`** (query) <span class="optional-badge">optional</span>
  - **Type:** `"auto" | "center" | "left" | "right" | "top" | "bottom" | "face"`
  - **Description:** Gravity/focus point
- **`trim`** (query) <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Crop margins (e.g., top:10,left:20)
- **`blur`** (query) <span class="optional-badge">optional</span>
  - **Type:** `integer`
  - **Description:** Blur radius (1-250)
- **`sharpen`** (query) <span class="optional-badge">optional</span>
  - **Type:** `integer`
  - **Description:** Sharpen amount (0-10)
- **`br`** (query) <span class="optional-badge">optional</span>
  - **Type:** `number`
  - **Description:** Brightness (0.5-2.0)
- **`co`** (query) <span class="optional-badge">optional</span>
  - **Type:** `number`
  - **Description:** Contrast (0.5-2.0)
- **`sat`** (query) <span class="optional-badge">optional</span>
  - **Type:** `number`
  - **Description:** Saturation (0-2.0)
- **`gam`** (query) <span class="optional-badge">optional</span>
  - **Type:** `number`
  - **Description:** Gamma (0.5-2.0)
- **`r`** (query) <span class="optional-badge">optional</span>
  - **Type:** `"0" | "90" | "180" | "270"`
  - **Description:** Rotation angle (0, 90, 180, 270)
- **`flip`** (query) <span class="optional-badge">optional</span>
  - **Type:** `"h" | "v" | "hv"`
  - **Description:** Flip direction (h=horizontal, v=vertical, hv=both)
- **`bg`** (query) <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Background color (hex without #)
- **`meta`** (query) <span class="optional-badge">optional</span>
  - **Type:** `"keep" | "copyright" | "none"`
  - **Description:** Metadata handling
- **`segment`** (query) <span class="optional-badge">optional</span>
  - **Type:** `"foreground"`
  - **Description:** AI-powered background removal. Output will have transparent background (use PNG/WebP format)

**Responses:**

**200:** Image successfully served

**403:** Image is private

**404:** Image not found

**410:** Image deleted

**429:** Too many custom transformation requests

---

#### <span class="method-badge method-get">GET</span> /i/{id}/{variant} {#get-i-id-variant}

Serve a specific image variant using the short ID format, with optional custom transformations.

**Path format:** `/i/{id}/{variant}`

**Examples:**

```
https://pixelflare.cc/i/ab12xy/w512
https://pixelflare.cc/i/ab12xy/w512?sharpen=5&q=90
https://pixelflare.cc/i/ab12xy.webp/w512 (format conversion + resize)
https://pixelflare.cc/i/ab12xy.avif/thumb (convert to AVIF thumbnail)
```

This combines the benefits of short URLs with on-demand image transformation. Query params override variant preset. Format conversion supported via extension.

**Parameters:**

- **`id`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Short image ID (6 characters). Supports format conversion by appending extension (e.g., ab12xy → ab12xy.webp)
- **`variant`** (path) <span class="required-badge">required</span>
  - **Type:** `"original" | "w128" | "w256" | "w512" | "w1024" | "w1536" | "w2048" | "thumb" | "og-image"`
  - **Description:**
- **`w`** (query) <span class="optional-badge">optional</span>
  - **Type:** `integer`
  - **Description:** Width in pixels (1-4096)
- **`h`** (query) <span class="optional-badge">optional</span>
  - **Type:** `integer`
  - **Description:** Height in pixels (1-4096)
- **`fit`** (query) <span class="optional-badge">optional</span>
  - **Type:** `"scale-down" | "contain" | "cover" | "crop" | "pad" | "squeeze"`
  - **Description:** Resize fit mode
- **`q`** (query) <span class="optional-badge">optional</span>
  - **Type:** `integer`
  - **Description:** Quality (1-100)
- **`f`** (query) <span class="optional-badge">optional</span>
  - **Type:** `"auto" | "avif" | "webp" | "jpeg" | "baseline-jpeg" | "png"`
  - **Description:** Output format
- **`g`** (query) <span class="optional-badge">optional</span>
  - **Type:** `"auto" | "center" | "left" | "right" | "top" | "bottom" | "face"`
  - **Description:** Gravity/focus point
- **`trim`** (query) <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Crop margins (e.g., top:10,left:20)
- **`blur`** (query) <span class="optional-badge">optional</span>
  - **Type:** `integer`
  - **Description:** Blur radius (1-250)
- **`sharpen`** (query) <span class="optional-badge">optional</span>
  - **Type:** `integer`
  - **Description:** Sharpen amount (0-10)
- **`br`** (query) <span class="optional-badge">optional</span>
  - **Type:** `number`
  - **Description:** Brightness (0.5-2.0)
- **`co`** (query) <span class="optional-badge">optional</span>
  - **Type:** `number`
  - **Description:** Contrast (0.5-2.0)
- **`sat`** (query) <span class="optional-badge">optional</span>
  - **Type:** `number`
  - **Description:** Saturation (0-2.0)
- **`gam`** (query) <span class="optional-badge">optional</span>
  - **Type:** `number`
  - **Description:** Gamma (0.5-2.0)
- **`r`** (query) <span class="optional-badge">optional</span>
  - **Type:** `"0" | "90" | "180" | "270"`
  - **Description:** Rotation angle (0, 90, 180, 270)
- **`flip`** (query) <span class="optional-badge">optional</span>
  - **Type:** `"h" | "v" | "hv"`
  - **Description:** Flip direction (h=horizontal, v=vertical, hv=both)
- **`bg`** (query) <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Background color (hex without #)
- **`meta`** (query) <span class="optional-badge">optional</span>
  - **Type:** `"keep" | "copyright" | "none"`
  - **Description:** Metadata handling
- **`segment`** (query) <span class="optional-badge">optional</span>
  - **Type:** `"foreground"`
  - **Description:** AI-powered background removal. Output will have transparent background (use PNG/WebP format)

**Responses:**

**200:** Image variant served

**400:** Invalid variant

**403:** Image is private

**404:** Image not found

**410:** Image deleted

**429:** Rate limited

---

#### <span class="method-badge method-get">GET</span> /{owner}/{album}/{filename} {#get-owner-album-filename}

Serve an image at its original size or apply custom transformations via query parameters.

**Path format:** `/{owner}/{album}/{filename}`

**Features:**

- Global edge caching via Cloudflare CDN
- Automatic content-type detection
- Support for private images with authentication
- CORS enabled for cross-origin requests
- ETag support for efficient caching
- Custom transformations via query parameters (w, h, fit, q, f, g, etc.)
- Format conversion via extension (e.g., .webp, .avif)

**Examples:**

```
https://pixelflare.cc/alice/vacation-2024/sunset.jpg
https://pixelflare.cc/alice/vacation-2024/sunset.jpg?w=800&h=600&fit=cover&q=85
https://pixelflare.cc/alice/vacation-2024/sunset.webp (format conversion)
https://pixelflare.cc/alice/vacation-2024/cloud.png.avif (convert PNG to AVIF)
```

**Parameters:**

- **`owner`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image owner username
- **`album`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Album slug
- **`filename`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image filename (with extension). Supports format conversion by changing/adding extension (e.g., sunset.jpg → sunset.webp)
- **`w`** (query) <span class="optional-badge">optional</span>
  - **Type:** `integer`
  - **Description:** Width in pixels (1-4096)
- **`h`** (query) <span class="optional-badge">optional</span>
  - **Type:** `integer`
  - **Description:** Height in pixels (1-4096)
- **`fit`** (query) <span class="optional-badge">optional</span>
  - **Type:** `"scale-down" | "contain" | "cover" | "crop" | "pad" | "squeeze"`
  - **Description:** Resize fit mode
- **`q`** (query) <span class="optional-badge">optional</span>
  - **Type:** `integer`
  - **Description:** Quality (1-100)
- **`f`** (query) <span class="optional-badge">optional</span>
  - **Type:** `"auto" | "avif" | "webp" | "jpeg" | "baseline-jpeg" | "png"`
  - **Description:** Output format
- **`g`** (query) <span class="optional-badge">optional</span>
  - **Type:** `"auto" | "center" | "left" | "right" | "top" | "bottom" | "face"`
  - **Description:** Gravity/focus point
- **`trim`** (query) <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Crop margins (e.g., top:10,left:20)
- **`blur`** (query) <span class="optional-badge">optional</span>
  - **Type:** `integer`
  - **Description:** Blur radius (1-250)
- **`sharpen`** (query) <span class="optional-badge">optional</span>
  - **Type:** `integer`
  - **Description:** Sharpen amount (0-10)
- **`br`** (query) <span class="optional-badge">optional</span>
  - **Type:** `number`
  - **Description:** Brightness (0.5-2.0)
- **`co`** (query) <span class="optional-badge">optional</span>
  - **Type:** `number`
  - **Description:** Contrast (0.5-2.0)
- **`sat`** (query) <span class="optional-badge">optional</span>
  - **Type:** `number`
  - **Description:** Saturation (0-2.0)
- **`gam`** (query) <span class="optional-badge">optional</span>
  - **Type:** `number`
  - **Description:** Gamma (0.5-2.0)
- **`r`** (query) <span class="optional-badge">optional</span>
  - **Type:** `"0" | "90" | "180" | "270"`
  - **Description:** Rotation angle (0, 90, 180, 270)
- **`flip`** (query) <span class="optional-badge">optional</span>
  - **Type:** `"h" | "v" | "hv"`
  - **Description:** Flip direction (h=horizontal, v=vertical, hv=both)
- **`bg`** (query) <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Background color (hex without #)
- **`meta`** (query) <span class="optional-badge">optional</span>
  - **Type:** `"keep" | "copyright" | "none"`
  - **Description:** Metadata handling
- **`segment`** (query) <span class="optional-badge">optional</span>
  - **Type:** `"foreground"`
  - **Description:** AI-powered background removal. Output will have transparent background (use PNG/WebP format)

**Responses:**

**200:** Image successfully served

**403:** Image is private and requires authentication

**404:** Image not found

**410:** Image has been deleted

**429:** Too many custom transformation requests

---

#### <span class="method-badge method-get">GET</span> /{owner}/{album}/{filename}/{variant} {#get-owner-album-filename-variant}

Serve a specific image variant (resized/optimized version) or apply custom transformations via query parameters.

**Path format:** `/{owner}/{album}/{filename}/{variant}`

**Available variants:** original, w128, w256, w512, w1024, w1536, w2048, thumb, og-image

**Features:**

- On-demand image transformation (if variant doesn't exist)
- Automatic format optimization (WebP when supported)
- Smart caching (variants are cached after first generation)
- Fallback to original for unsupported formats (e.g., SVG)
- Custom transformations via query parameters override variant preset
- Format conversion via extension (e.g., .webp, .avif)

**Examples:**

```
https://pixelflare.cc/alice/vacation-2024/sunset.jpg/w1024
https://pixelflare.cc/alice/vacation-2024/sunset.jpg/w1024?blur=10&sharpen=5
https://pixelflare.cc/alice/vacation-2024/sunset.webp/w1024 (format conversion + resize)
https://pixelflare.cc/alice/vacation-2024/photo.png.avif/thumb (convert to AVIF thumbnail)
```

When query params are provided, they override the variant preset.

**Parameters:**

- **`owner`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image owner username
- **`album`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Album slug
- **`filename`** (path) <span class="required-badge">required</span>
  - **Type:** `string`
  - **Description:** Image filename (with extension). Supports format conversion by changing/adding extension (e.g., sunset.jpg → sunset.webp)
- **`variant`** (path) <span class="required-badge">required</span>
  - **Type:** `"original" | "w128" | "w256" | "w512" | "w1024" | "w1536" | "w2048" | "thumb" | "og-image"`
  - **Description:**
- **`w`** (query) <span class="optional-badge">optional</span>
  - **Type:** `integer`
  - **Description:** Width in pixels (1-4096)
- **`h`** (query) <span class="optional-badge">optional</span>
  - **Type:** `integer`
  - **Description:** Height in pixels (1-4096)
- **`fit`** (query) <span class="optional-badge">optional</span>
  - **Type:** `"scale-down" | "contain" | "cover" | "crop" | "pad" | "squeeze"`
  - **Description:** Resize fit mode
- **`q`** (query) <span class="optional-badge">optional</span>
  - **Type:** `integer`
  - **Description:** Quality (1-100)
- **`f`** (query) <span class="optional-badge">optional</span>
  - **Type:** `"auto" | "avif" | "webp" | "jpeg" | "baseline-jpeg" | "png"`
  - **Description:** Output format
- **`g`** (query) <span class="optional-badge">optional</span>
  - **Type:** `"auto" | "center" | "left" | "right" | "top" | "bottom" | "face"`
  - **Description:** Gravity/focus point
- **`trim`** (query) <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Crop margins (e.g., top:10,left:20)
- **`blur`** (query) <span class="optional-badge">optional</span>
  - **Type:** `integer`
  - **Description:** Blur radius (1-250)
- **`sharpen`** (query) <span class="optional-badge">optional</span>
  - **Type:** `integer`
  - **Description:** Sharpen amount (0-10)
- **`br`** (query) <span class="optional-badge">optional</span>
  - **Type:** `number`
  - **Description:** Brightness (0.5-2.0)
- **`co`** (query) <span class="optional-badge">optional</span>
  - **Type:** `number`
  - **Description:** Contrast (0.5-2.0)
- **`sat`** (query) <span class="optional-badge">optional</span>
  - **Type:** `number`
  - **Description:** Saturation (0-2.0)
- **`gam`** (query) <span class="optional-badge">optional</span>
  - **Type:** `number`
  - **Description:** Gamma (0.5-2.0)
- **`r`** (query) <span class="optional-badge">optional</span>
  - **Type:** `"0" | "90" | "180" | "270"`
  - **Description:** Rotation angle (0, 90, 180, 270)
- **`flip`** (query) <span class="optional-badge">optional</span>
  - **Type:** `"h" | "v" | "hv"`
  - **Description:** Flip direction (h=horizontal, v=vertical, hv=both)
- **`bg`** (query) <span class="optional-badge">optional</span>
  - **Type:** `string`
  - **Description:** Background color (hex without #)
- **`meta`** (query) <span class="optional-badge">optional</span>
  - **Type:** `"keep" | "copyright" | "none"`
  - **Description:** Metadata handling
- **`segment`** (query) <span class="optional-badge">optional</span>
  - **Type:** `"foreground"`
  - **Description:** AI-powered background removal. Output will have transparent background (use PNG/WebP format)

**Responses:**

**200:** Image variant successfully served (or original if variant generation not supported)

**400:** Invalid variant specified

**403:** Image is private and requires authentication

**404:** Image not found

**410:** Image has been deleted

**429:** Rate limit exceeded for variant generation

---

---

### Additional Resources

- [Interactive API Docs](https://pixelflare.cc/api/v1/docs) - Test endpoints with Scalar UI
- [OpenAPI Spec](/api/v1/openapi.json) - Download the OpenAPI JSON specification
- [Authentication Guide](/deploy/config/authentication) - Learn about API authentication
- [Rate Limiting](/deploy/config/rate-limiting) - Understand rate limits

### Support

For issues or questions, visit:

- [GitHub Issues](https://github.com/lissy93/pixelflare/issues)
- [Documentation](https://pixelflare.cc/docs)
- [Community Forum](https://github.com/lissy93/pixelflare/discussions)

<style>
.method-badge {
  display: inline-block;
  padding: 3px 8px;
  margin-right: 8px;
  font-size: 0.85em;
  font-weight: 600;
  color: #fff;
  border-radius: 3px;
  text-transform: uppercase;;
}

.required-badge {
  display: inline-block;
  padding: 2px 6px;
  font-size: 0.75em;
  font-weight: 600;
  color: #fff;
  background: #dc2626;
  border-radius: 3px;;
}

.optional-badge {
  display: inline-block;
  padding: 2px 6px;
  font-size: 0.75em;
  font-weight: 600;
  color: #64748b;
  background: #e2e8f0;
  border-radius: 3px;;
}

.method-get {
  background: #10b981;;
}

.method-post {
  background: #3b82f6;;
}

.method-put {
  background: #f59e0b;;
}

.method-patch {
  background: #8b5cf6;;
}

.method-delete {
  background: #ef4444;;
}

html.dark .optional-badge {
  color: #cbd5e1;
  background: #334155;
}

html.dark .method-badge {
  opacity: 0.9;
}
</style>

<!-- END_API_DOCS -->
