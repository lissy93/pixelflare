---
title: "Public Image Embedding Guide"
---

# Public Image Embedding Guide

## Overview

Images served through PixelFlare CDN can be embedded anywhere on the web using standard HTML `<img>` tags or CSS `background-image` properties. The CDN is configured for maximum compatibility with modern browsers and embedding platforms.

## Embedding Images

### Basic HTML

```html
<img src="https://cdn.example.com/owner/album/image.jpg" alt="Description">
```

### With Variants (Responsive Images)

```html
<img
  src="https://cdn.example.com/owner/album/image.jpg/w1024"
  srcset="
    https://cdn.example.com/owner/album/image.jpg/w512 512w,
    https://cdn.example.com/owner/album/image.jpg/w1024 1024w,
    https://cdn.example.com/owner/album/image.jpg/w2048 2048w
  "
  sizes="(max-width: 768px) 100vw, 50vw"
  alt="Description"
>
```

### CSS Background

```css
.hero {
  background-image: url('https://cdn.example.com/owner/album/hero.jpg/w1536');
  background-size: cover;
}
```

### Markdown

```markdown
![Alt text](https://cdn.example.com/owner/album/image.jpg)
```

## CORS Configuration

The CDN is configured to allow embedding from **any origin**:

```http
Access-Control-Allow-Origin: *
Access-Control-Allow-Methods: GET, HEAD, OPTIONS
Access-Control-Max-Age: 86400
```

This means images work in:
- ✅ Any website (cross-origin requests)
- ✅ Canvas/WebGL applications
- ✅ Client-side JavaScript (fetch, XMLHttpRequest)
- ✅ Social media platforms (Open Graph, Twitter Cards)
- ✅ Email clients (most modern clients)
- ✅ Mobile apps (webviews)

## Private Images

**Important:** Private images (`is_private: true`) require authentication and **cannot** be embedded publicly.

When a private image is accessed:
- Returns **403 Forbidden** without authentication
- Requires the authenticated user to be the image owner
- Only accessible via API with valid credentials

To embed images publicly, ensure they are **not** marked as private.

## Caching & Performance

### Browser Caching

Images are served with aggressive cache headers:

```http
Cache-Control: public, max-age=31536000, immutable
ETag: "..."
```

- **31536000 seconds** = 1 year cache duration
- **immutable** = browser never revalidates (saves bandwidth)
- **ETag** = supports conditional requests (304 Not Modified)

### CDN Caching

Cloudflare's global CDN automatically caches images:
- Cached at 300+ edge locations worldwide
- ~95% cache hit rate after initial request
- Automatic cache invalidation if you delete/update the image

### Performance Tips

1. **Use variants** for responsive images (smaller sizes load faster)
2. **WebP/AVIF format** - Browser automatically selects best format via `format=auto`
3. **Lazy loading** - Use `loading="lazy"` attribute for below-fold images
4. **Preload critical images** - Use `<link rel="preload">` for hero images

## Content Security Policy (CSP)

If your site uses CSP, add the CDN domain to `img-src`:

```http
Content-Security-Policy: img-src 'self' https://cdn.example.com;
```

## Hotlinking Protection

**Status:** Not currently implemented

The CDN allows hotlinking from any domain (by design). To add hotlinking protection:

1. **Referer checks** - Block requests from specific domains
2. **Signed URLs** - Require time-limited signed URLs for access
3. **Rate limiting** - Limit requests per IP (already implemented)

These features can be added to the Worker CDN route if needed.

## Image Formats Supported

- **JPEG/JPG** - Standard photos
- **PNG** - Transparency, graphics
- **WebP** - Modern format, better compression
- **AVIF** - Next-gen format (where supported)
- **GIF** - Animations (served as-is, not transformed)
- **SVG** - Vector graphics (served as-is)

## Testing Embeds

### Test in Browser

```bash
# Check CORS headers
curl -I -H "Origin: https://example.com" \
  https://cdn.example.com/owner/album/image.jpg

# Should see:
# Access-Control-Allow-Origin: *
```

### Test OPTIONS Preflight

```bash
curl -X OPTIONS \
  -H "Origin: https://example.com" \
  -H "Access-Control-Request-Method: GET" \
  https://cdn.example.com/owner/album/image.jpg
```

### Test in HTML

```html
<!DOCTYPE html>
<html>
<head>
  <title>Image Embed Test</title>
</head>
<body>
  <img src="https://cdn.example.com/owner/album/test.jpg"
       onload="console.log('✓ Image loaded')"
       onerror="console.error('✗ Image failed to load')">

  <script>
    // Test via fetch (checks CORS)
    fetch('https://cdn.example.com/owner/album/test.jpg')
      .then(r => r.blob())
      .then(() => console.log('✓ Fetch successful (CORS works)'))
      .catch(e => console.error('✗ Fetch failed:', e));
  </script>
</body>
</html>
```

## Social Media Embeds

### Open Graph (Facebook, LinkedIn)

```html
<meta property="og:image" content="https://cdn.example.com/owner/album/social.jpg/og-image">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
```

### Twitter Cards

```html
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="https://cdn.example.com/owner/album/social.jpg/og-image">
```

### Note on Social Media

Social media platforms may cache images for extended periods. If you update an image:
- The URL doesn't change (same path)
- Social media shows the cached version
- **Solution:** Use query parameters to bust cache: `?v=2`

## Troubleshooting

### Image Won't Load

1. **Check if image is private**
   ```bash
   curl -I https://cdn.example.com/owner/album/image.jpg
   # If 403: Image is private
   ```

2. **Check CORS in browser console**
   - Look for CORS errors in Network tab
   - Verify `Access-Control-Allow-Origin: *` in response headers

3. **Verify URL format**
   - Must be: `https://cdn.example.com/{owner}/{album}/{filename}`
   - Optional variant: `https://cdn.example.com/{owner}/{album}/{filename}/{variant}`

### Image Loads But Canvas/JS Fails

This is a CORS issue with `<canvas>` tainted by cross-origin images:

```javascript
// Add crossOrigin attribute
const img = new Image();
img.crossOrigin = 'anonymous';
img.src = 'https://cdn.example.com/owner/album/image.jpg';
```

Or in HTML:
```html
<img crossorigin="anonymous" src="https://cdn.example.com/...">
```

### Slow Initial Load

First request to a new image is slower (cold cache):
- First request: ~200-500ms (Worker + R2 fetch)
- Cached requests: ~20-50ms (served from edge)

Mitigate with:
- Preloading critical images on upload
- Using common variants that are pre-cached
- Enabling variant queue for automatic pre-generation

## Summary

✅ **You're already configured for public embedding!**

The current setup includes:
- ✅ CORS headers allowing all origins (`Access-Control-Allow-Origin: *`)
- ✅ OPTIONS preflight handling for cross-origin requests
- ✅ Proper cache headers for performance
- ✅ Content-Disposition: inline for browser display
- ✅ Support for all standard embedding methods

**No additional R2 bucket configuration needed** - everything is handled by the Worker.
