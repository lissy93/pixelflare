---
title: Uploads
description: All the ways to upload images to Pixelflare, from drag and drop and pasting to URLs, ZIPs, screenshots and your camera
head:
  - - meta
    - name: keywords
      content: upload images, image upload, drag and drop upload, bulk upload, import images from url, zip upload, image hosting
---

# Uploading Images

Head to **Upload** in the sidebar. Add as many images as you like, set their options, then hit **Upload**.

## Ways to Add Images

- **Drag and drop** images onto the page
- **Browse Files** to pick them from your device
- **Paste** with <kbd>Ctrl</kbd>+<kbd>V</kbd> (or <kbd>⌘</kbd>+<kbd>V</kbd>). This works for copied images, files, and image URLs
- **Import from URL** to fetch images from the web, up to 20 at a time
- **Import Folder or ZIP** to add every image in a folder, or a ZIP archive up to 500 MB
- **Capture Screenshot** of your screen, a window, or a browser tab
- **Take Photo** with your camera or webcam

You can upload JPEG, PNG, WebP, AVIF, GIF, SVG and HEIC images, up to 100 MB each.

## Upload Settings

The **Upload Settings** panel applies to every image in the batch:

| Setting            | What it does                                                                                   |
| ------------------ | ---------------------------------------------------------------------------------------------- |
| Album              | Which album the images go in. You can create a new one from here too                           |
| Bulk Tags          | Tags added to every image                                                                      |
| License            | How others may use your images                                                                 |
| Visibility         | **Public**, **Unlisted** (anyone with the link) or **Private** (only you)                      |
| Expiration         | Delete the images automatically after an hour, day, week, month or year                        |
| NSFW               | Marks the images as explicit, on instances that allow it                                       |
| Strip Metadata     | Removes EXIF data, like your camera details and location                                       |
| Preserve Extension | Keeps the file extension in the image's URL                                                    |
| Encrypt at Rest    | Encrypts the stored images, if you've [set up encryption](/usage/ui/settings#image-encryption) |
| Embed License      | Writes the license into the image file itself                                                  |

To change the defaults, so you don't have to set them every time, go to **Settings → Upload Settings**. See [Image Options](/usage/ui/image-options) for more on what each one does.

## Editing Before You Upload

Each image in the list has its own card. Expand a card's options to give that image its own tags, alt text and settings, without changing the rest of the batch.

The **Edit image** button on a card opens the built-in editor, where you can crop, rotate, flip, resize, adjust colours, apply filters or compress the image before it's uploaded. The file on your device is left untouched.

## While It Uploads

You'll see the progress of each image as it goes. If you try to close the tab before everything's uploaded, you'll be asked to confirm first, so nothing gets lost by accident.

Once they're done, your images are ready to use straight away, see [Images](/usage/ui/images).

> [!TIP]
> To upload from a script or another app instead, use the [API](/usage/api), or the [MCP server](/usage/mcp) to upload from an AI assistant.
