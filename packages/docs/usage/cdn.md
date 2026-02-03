---
title: CDN Usage
description: How to request images via the Pixelflare CDN
---

# CDN Usage

After uploading an image, you can request it via the CDN in different sizes, formats, and with transformations.

## Original Image

By default, images are served at:

**Main domain:**
```
https://pixelflare.cc/{owner}/{album}/{filename}
https://pixelflare.cc/i/{image-id}
```

**Custom domain** (if configured):
```
https://yourdomain.com/{album}/{filename}
https://yourdomain.com/{image-id}
```

When using a custom domain, the owner is inferred from the domain, and the `/i/` prefix for short IDs is optional.

**Examples:**
```
https://pixelflare.cc/alicia/pics/dino.jpg
https://pixelflare.cc/i/i777nn
http://cdn.as93.net/pics/dino.jpg
http://cdn.as93.net/i777nn
```

## Preset Variants

To request a resized image, append the variant to the URL. This saves bandwidth and speeds up your site.

Available variants: `original`, `w128`, `w256`, `w512`, `w1024`, `w1536`, `w2048`, `thumb`, `og-image`

**URL format:**
```
https://pixelflare.cc/{owner}/{album}/{filename}/{variant}
https://pixelflare.cc/i/{image-id}/{variant}
```

**Examples:**
```
https://pixelflare.cc/alicia/pics/dino.jpg/w512
https://pixelflare.cc/i/i777nn/thumb
http://cdn.as93.net/pics/dino.jpg/w1024
http://cdn.as93.net/i777nn/w128
```

### Variant Details

| Variant | Dimensions | Use Case |
|---------|------------|----------|
| `original` | Full size | Original image |
| `w128` | 128px width | Tiny preview |
| `w256` | 256px width | Small thumbnail |
| `w512` | 512px width | Medium size |
| `w1024` | 1024px width | Large display |
| `w1536` | 1536px width | Extra large |
| `w2048` | 2048px width | Very large |
| `thumb` | 128×128 | Square thumbnail (cropped) |
| `og-image` | 1200×630 | Social media card (cropped) |

## Format Conversion

Modern formats like WebP and AVIF can be significantly more efficient. Pixelflare supports on-the-fly format conversion.

Supported formats: `webp`, `avif`, `png`, `jpg`, `jpeg`

You can request a specific format by adding or changing the file extension:

**Examples:**
```
https://pixelflare.cc/alicia/pics/dino.jpg
https://pixelflare.cc/alicia/pics/dino.webp
https://pixelflare.cc/alicia/pics/dino.avif
https://pixelflare.cc/i/i777nn.png
http://cdn.as93.net/pics/dino.jpg
http://cdn.as93.net/i777nn.webp
```

### Combining Variants and Formats

You can request both a specific size and format:

```
https://pixelflare.cc/alicia/pics/dino.webp/w512
https://pixelflare.cc/i/i777nn.avif/thumb
http://cdn.as93.net/pics/dino.png/w1024
```

## Advanced Transformations

For precise control, use query parameters to specify dimensions, quality, cropping, effects, and more.

**Example:**
```
https://pixelflare.cc/alicia/pics/dino.jpg?w=800&h=600&fit=cover&q=85
```

### Available Parameters

#### Format Conversion
```
f=webp, f=avif, f=png, f=jpg, f=jpeg, f=auto
```

`f=auto` enables format auto-negotiation based on the browser's Accept header.

#### Dimensions
```
w=<pixels>    Width (1-9999)
h=<pixels>    Height (1-9999)
```

#### Fit Modes

How the image should be resized:

```
fit=scale-down    Don't enlarge, only shrink
fit=contain       Fit inside dimensions, preserve aspect ratio
fit=cover         Cover dimensions, crop excess
fit=crop          Crop to exact dimensions
fit=pad           Pad with background color
fit=squeeze       Ignore aspect ratio
```

#### Quality
```
q=<1-100>    JPEG/WebP quality
```

#### Gravity (Crop Position)

Where to focus when cropping:

```
g=center, g=top, g=bottom, g=left, g=right
g=auto, g=face
```

- `auto`  Smart cropping (detects important areas)
- `face`  Focus on detected faces

#### Trim (Manual Crop)

Crop specific pixels from each edge:

```
trim=top:10,left:20,right:20,bottom:10
```

Maximum: 1000 pixels per side.

#### Effects
```
blur=<1-250>      Blur radius
sharpen=<0-10>    Sharpen amount
br=<0.5-2.0>      Brightness multiplier
co=<0.5-2.0>      Contrast multiplier
sat=<0-2.0>       Saturation multiplier (0 = grayscale)
gam=<0.5-2.0>     Gamma correction
```

#### Rotation & Flip
```
r=0, r=90, r=180, r=270    Rotate degrees
flip=h, flip=v, flip=hv    Horizontal, vertical, or both
```

#### Background Color
```
bg=<hex>    Background color (6-char hex without #)
            Example: bg=ffffff (white)
```

#### Metadata
```
meta=keep         Keep all metadata
meta=none         Strip all metadata
meta=copyright    Keep only copyright
```

### Advanced Examples

**Thumbnail with blur:**
```
https://pixelflare.cc/alicia/pics/dino.jpg?w=200&h=200&fit=cover&blur=5
```

**High-quality WebP:**
```
https://pixelflare.cc/alicia/pics/dino.jpg?w=1200&h=800&f=webp&q=90
```

**Grayscale with contrast:**
```
https://pixelflare.cc/alicia/pics/dino.jpg?sat=0&co=1.3
```

**Rotated and flipped:**
```
https://pixelflare.cc/alicia/pics/dino.jpg?r=90&flip=h
```

### Important Notes

- On the public instance, custom transformations are only available to paid users
- Maximum 100 custom transformations cached per image
- Query parameters override preset variants and URL-specified formats

## How It Works

### Caching

Images are cached at Cloudflare's edge with immutable cache headers (1 year). Once a variant or transformation is generated, it's cached to R2 storage for instant delivery worldwide.

The first request might take a moment to generate, but subsequent requests are instant.

### Cross-Extension Matching

Pixelflare automatically finds images regardless of extension. If you request `logo.webp` but the database has `logo.png`, it'll find it and convert to WebP.

This means you can request any supported format regardless of what was originally uploaded.

### Private Images

Private images require authentication (session cookie or `Authorization: Bearer <token>` header). Format conversion and variants work normally for authenticated users.

### Encrypted Images

Encrypted images require an access token in the URL:

```
https://pixelflare.cc/alicia/private/secret.jpg?t=ACCESS_TOKEN
```

**Note:** Format conversion is not available for encrypted images (security restriction).

## Best Practices

- Use preset variants (`w512`, `w1024`) instead of custom transforms when possible
- Request WebP or AVIF for modern browsers
- Use `q=80-85` for most use casesthe quality difference is imperceptible
- For responsive images, use multiple variants with `srcset`

**Responsive image example:**
```html
<img
  src="https://pixelflare.cc/alicia/pics/photo.jpg/w512"
  srcset="
    https://pixelflare.cc/alicia/pics/photo.jpg/w512 512w,
    https://pixelflare.cc/alicia/pics/photo.jpg/w1024 1024w,
    https://pixelflare.cc/alicia/pics/photo.jpg/w2048 2048w
  "
  sizes="(max-width: 768px) 512px, 1024px"
  alt="Photo description"
/>
```
