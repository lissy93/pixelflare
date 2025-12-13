---
title: CDN Embedding
description: How to embed images in your website
---

# CDN Embedding

<UnderDevelopment />

Learn how to embed Pixelflare images in your websites and applications.

## Direct URLs

Every uploaded image gets a permanent CDN URL:

```
https://cdn.yourdomain.com/{image-id}
https://cdn.yourdomain.com/{image-id}/{variant}
```

## Image Variants

Request specific sizes on-the-fly:

```html
<img src="https://cdn.yourdomain.com/abc123/w800" alt="Image">
```

Available variants:
- `w128`, `w256`, `w512`, `w800`, `w1024`, `w1600`, `w2400`
- `thumb` - 256x256 square thumbnail

## Custom Transformations

Beyond preset variants, you can apply custom transformations using URL query parameters. This lets you request specific dimensions, quality, effects and more.

### Basic Usage

```html
<img src="https://cdn.yourdomain.com/abc123?w=400&h=300&fit=cover&q=85" alt="Custom">
```

### Available Parameters

**Dimensions:**
- `w` - Width in pixels (1-9999)
- `h` - Height in pixels (1-9999)
- `fit` - Resize mode: `scale-down`, `contain`, `cover`, `crop`, `pad`

**Quality & Format:**
- `q` - Quality (1-100, default 85)
- `f` - Format: `auto`, `avif`, `webp`, `jpeg`, `png`

**Positioning:**
- `g` - Gravity/focus: `auto`, `center`, `face`, `left`, `right`, `top`, `bottom`

**Effects:**
- `blur` - Blur radius (1-250)
- `sharpen` - Sharpen amount (1-10)
- `br` - Brightness (0.5-2.0)
- `co` - Contrast (0.5-2.0)
- `sat` - Saturation (0-2.0)
- `gam` - Gamma (0.5-2.0)

**Transformations:**
- `r` - Rotation: `0`, `90`, `180`, `270`
- `flip` - Flip: `h` (horizontal), `v` (vertical), `hv` (both)
- `bg` - Background color (6-digit hex without #, e.g., `ffffff` for white, `ff0000` for red)

### Examples

Square thumbnail with blur:
```html
<img src="https://cdn.yourdomain.com/abc123?w=200&h=200&fit=cover&blur=10">
```

High quality WebP:
```html
<img src="https://cdn.yourdomain.com/abc123?w=1200&f=webp&q=95">
```

Enhanced portrait:
```html
<img src="https://cdn.yourdomain.com/abc123?w=800&sharpen=5&sat=1.2&br=1.1">
```

### Rate Limiting

Custom transformations are rate-limited to prevent abuse:
- 10 new custom variants per 60 seconds per IP
- Once cached, unlimited access to that exact variant
- Preset variants are not rate-limited

## Responsive Images

Use `srcset` for responsive images:

```html
<img
  src="https://cdn.yourdomain.com/abc123/w800"
  srcset="
    https://cdn.yourdomain.com/abc123/w512 512w,
    https://cdn.yourdomain.com/abc123/w800 800w,
    https://cdn.yourdomain.com/abc123/w1600 1600w
  "
  sizes="(max-width: 768px) 100vw, 800px"
  alt="Responsive image"
>
```

## Markdown

```markdown
![Alt text](https://cdn.yourdomain.com/abc123/w800)
```

## Best Practices

1. **Always specify a variant** - Don't serve full-size images when smaller will do
2. **Use responsive images** - Leverage `srcset` for better performance
3. **Set alt text** - For accessibility and SEO
4. **Lazy loading** - Use `loading="lazy"` for images below the fold

## See Also

- [API Reference](/usage/api) - Programmatic access
- [Image Transformations](/deploy/config/transformations) - Configuration
