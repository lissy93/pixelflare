---
title: API Reference
description: Pixelflare REST API documentation
priority: 15
featured: true
---

# API Reference

<UnderDevelopment />

Complete REST API documentation for programmatic access.

## Authentication

All API requests require authentication via API key:

```bash
curl -H "Authorization: Bearer YOUR_API_KEY" \
  https://api.yourdomain.com/images
```

## Endpoints

### Images

<ApiEndpoint
  method="GET"
  path="/api/images"
  description="List all images"
  :auth="true"
/>

<ApiEndpoint
  method="POST"
  path="/api/images/upload"
  description="Upload a new image"
  :auth="true"
/>

<ApiEndpoint
  method="GET"
  path="/api/images/:id"
  description="Get image details"
  :auth="true"
/>

<ApiEndpoint
  method="DELETE"
  path="/api/images/:id"
  description="Delete an image"
  :auth="true"
/>

### Albums

<ApiEndpoint
  method="GET"
  path="/api/albums"
  description="List all albums"
  :auth="true"
/>

<ApiEndpoint
  method="POST"
  path="/api/albums"
  description="Create a new album"
  :auth="true"
/>

### Tags

<ApiEndpoint
  method="GET"
  path="/api/tags"
  description="List all tags"
  :auth="true"
/>

## Rate Limits

Default rate limits:

- 100 requests per minute
- 1000 requests per hour

## Error Responses

All errors follow this format:

```json
{
  "error": "Error message",
  "code": "ERROR_CODE"
}
```

## Examples

Full examples coming soon.
