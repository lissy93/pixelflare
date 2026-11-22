---
title: Images
description: Browse, view, share and manage your images in the Pixelflare web app, including embed codes, bulk actions and the recycle bin
head:
  - - meta
    - name: keywords
      content: manage images, image gallery, embed codes, copy image url, bulk download, image variants, recycle bin
---

# Managing Images

Your images live in **Images** in the sidebar, or in **Albums** once you've made some. Click any image to open it.

## Browsing

At the top of the list you can:

- **Search** by filename or description
- **Filter** to one album, or to images with certain tags
- **Sort** by **Newest First**, or **Top** to see your most requested images first
- **Switch view** between **Grid** and **Details**, a table with each image's size, date, requests, bandwidth and top countries

For more powerful searching, see [Search](/usage/ui/search).

## Quick Actions

Right-click any image (or press <kbd>Shift</kbd>+<kbd>F10</kbd>) for its menu:

| Action          | What it does                                         |
| --------------- | ---------------------------------------------------- |
| View            | Opens the image's page                               |
| Open in new tab | Opens the image in a new tab                         |
| Copy URL        | Copies its link, ready to share                      |
| Download Image  | Saves the original to your device                    |
| Edit Info       | Changes its alt text, tags and visibility            |
| Edit Image      | Opens it in the editor, to crop, resize or adjust it |
| Move            | Moves it to another album                            |
| Replace         | Swaps in a new file, keeping the same URL            |
| Delete          | Moves it to the recycle bin                          |

## Selecting Several Images

Hover over an image and tick its checkbox to select it. Hold <kbd>Shift</kbd> to select everything between two images, or <kbd>Ctrl</kbd> (or <kbd>⌘</kbd>) to add one at a time.

With images selected, you can **Copy URLs**, **Download** them all as a ZIP, **Apply Tags** to all of them, or **Delete Selected**.

## The Image Page

Opening an image shows a large preview, along with everything about it:

- **Embed Codes** to copy a link or snippet for wherever you're using it. Choose the size, format and style, from a plain URL, Markdown or HTML to BBCode, Next.js, Hugo and more
- **Variants**, the resized copies that have been generated so far, which you can copy, download or regenerate
- **Usage Stats**, showing requests, bandwidth and top countries, if your instance has [analytics](/usage/ui/analytics) turned on
- **Image Details** like its ID, size, format and visibility
- **Expiration**, to set or change when the image is deleted
- **EXIF** data from the camera, unless it was stripped on upload
- **AI Analysis**, with labels, a caption and colours, if your instance has AI classification turned on
- **License**, showing how others may use the image

The toolbar at the top has the same actions as the right-click menu.

To choose which embed formats you see, and whether links use the full path or a short ID, go to **Settings → Embed Settings**.

## Image Links

Every image has a permanent link, and you can resize or convert it just by changing the URL. For example:

```
https://pixelflare.cc/alicia/holiday/beach.jpg       # the original
https://pixelflare.cc/alicia/holiday/beach.jpg/w512  # 512px wide
https://pixelflare.cc/alicia/holiday/beach.webp/w512 # 512px wide, as WebP
```

See [CDN Usage](/usage/cdn) for every size, format and option.

## Deleting and Restoring

Deleting an image moves it to the **Recycle Bin**, where it stays for 30 days (unless your instance is set differently) before it's gone for good. Until then, you can restore it, or delete it permanently straight away.

You'll find the recycle bin linked from the **Data** page, or at `/app/recycle-bin`. It also lists images that are about to expire.
