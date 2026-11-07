---
name: pixelflare
description: Upload, host, find and organise images in the user's Pixelflare library, and get CDN URLs to embed them in websites, READMEs and docs. Use when the user mentions Pixelflare, wants an image uploaded or hosted, needs a public URL for an image, or wants to tidy alt text, tags or albums.
allowed-tools:
  - mcp__plugin_pixelflare_pixelflare__list_images
  - mcp__plugin_pixelflare_pixelflare__get_image
  - mcp__plugin_pixelflare_pixelflare__list_albums
  - mcp__plugin_pixelflare_pixelflare__list_tags
  - mcp__plugin_pixelflare_pixelflare__get_usage
---

# Pixelflare

Pixelflare is an image CDN. Its MCP tools manage the user's image library, and every image gets URLs you can embed anywhere.

## If the tools are missing or failing

The tools are named `mcp__plugin_pixelflare_pixelflare__*`. If none are available, or calls fail with a 401, the plugin has no working API key. Tell the user to:

1. Create a key at https://pixelflare.cc/app/settings/api-keys, or the same page on their own instance.
2. Run `/plugin configure pixelflare@pixelflare`, paste the key in, then restart Claude Code. Self-hosters set their API URL there too.

Never ask for the key in chat, and never print or save it. If only some tools are missing, the key lacks a scope. `create_image`, `update_image`, `create_album` and `restore_image` need `write`, and `delete_image` needs `delete`.

## Uploading

1. Call `create_image` with the filename and `content_type`. Set the album, tags, alt text and visibility in the same call.
2. Run the curl command from the result, `curl -sS -T <file> '<upload_url>'`. The signed URL is its only credential, so it needs no API key. In Windows PowerShell, call `curl.exe`.
3. The image is live once curl prints `"success":true`. Each upload URL works once and expires after an hour, so upload straight after creating.

Pixelflare takes JPEG, PNG, WebP, AVIF, GIF, SVG and HEIC files. Only upload images the user wants hosted, and don't move images a project keeps in its repo unless asked. Before a big batch, check `get_usage`, as each plan has an image limit.

Look at each image before writing its alt text, rather than guessing from the filename. For one that's already uploaded, download a small variant like `/w512` and view that.

New images are `unlisted`, so the URL works for anyone but they're not on the user's public profile. `public` lists them there too. `private` images return 403 to everyone but the owner, so never embed those. New albums are private, which only hides them from the profile.

## Using image URLs

Build URLs from `urls.default` in the result, like `https://pixelflare.cc/{owner}/{album}/{filename}`, as custom domains and self-hosted instances use other hosts. Never use `urls.original`, which is an internal storage path. On pixelflare.cc, every image also has a short URL, `https://pixelflare.cc/i/{id}`.

- **Size:** append `/w128`, `/w256`, `/w512`, `/w1024`, `/w1536` or `/w2048` for a width, `/thumb` for a 128px square, or `/og-image` for a 1200×630 social card.
- **Format:** change the extension to `.webp`, `.avif` or `.jpg`, as in `.../sunset.webp/w1024` or `/i/{id}.webp`.

These work as soon as the upload finishes. On web pages, use a sized variant rather than the original, with `srcset` for responsive images:

```html
<img
  src="https://pixelflare.cc/alicia/pics/sunset.webp/w1024"
  srcset="
    https://pixelflare.cc/alicia/pics/sunset.webp/w512   512w,
    https://pixelflare.cc/alicia/pics/sunset.webp/w1024 1024w,
    https://pixelflare.cc/alicia/pics/sunset.webp/w2048 2048w
  "
  sizes="(max-width: 768px) 100vw, 1024px"
  alt="Sun setting over the sea"
/>
```

In Markdown, use `![Sun setting over the sea](https://pixelflare.cc/alicia/pics/sunset.webp/w1024)`. On pixelflare.cc, custom transforms such as `?w=800&h=600&fit=cover` need a paid plan, see https://pixelflare.cc/docs/usage/cdn.

## Finding and editing

- `list_images` returns a page at a time. Pass `next_cursor` back as `cursor` for the next one.
- `get_image` takes up to 50 comma-separated ids in one call.
- `update_image` replaces the whole `tags` list, so include the tags you want to keep.
- `delete_image` is a soft delete that `restore_image` can undo, for 30 days by default. Confirm with the user before deleting.
- Only set `expiration` when the user asks, as the image is deleted once it passes.
