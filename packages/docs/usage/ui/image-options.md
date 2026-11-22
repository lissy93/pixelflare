---
title: Image Options
description: What each Pixelflare image option does, from visibility, expiry and licenses to alt text, tags, metadata stripping and encryption
head:
  - - meta
    - name: keywords
      content: image visibility, image license, creative commons license, alt text, exif metadata, image expiry, encrypted images
---

# Image Options

Every image has a few options, which control who can see it, how long it lasts, and what others may do with it. You set them when you [upload](/usage/ui/uploads), and can change some of them later.

To set your own defaults for new uploads, go to **Settings → Upload Settings**.

## Visibility

| Option       | Who can see it                                     |
| ------------ | -------------------------------------------------- |
| **Public**   | Anyone, and it can appear on your public profile   |
| **Unlisted** | Anyone with the link, but it isn't listed anywhere |
| **Private**  | Only you, while signed in                          |

New uploads are **Unlisted** unless you change the default. Change an image's visibility any time with **Edit Info**.

## Expiration

Set an image to delete itself after **1 Hour**, **1 Day**, **1 Week**, **1 Month** or **1 Year**, or keep it **Forever** (the default). Handy for screenshots and one-off shares.

You can change or remove an expiry from the **Expiration** section on the image's page. Images that are about to expire are also listed in the recycle bin, under **Expiring Soon**.

## License

The license tells people how they're allowed to use your image. You can pick from:

- **All Rights Reserved**, the usual copyright
- **Creative Commons** licenses: CC0, CC BY, CC BY-SA, CC BY-NC, CC BY-NC-SA, CC BY-ND and CC BY-NC-ND
- **Public Domain**, **MIT**, **Apache 2.0** or **GPL 3.0**
- Your own **custom licenses**, which you can create in **Settings → Upload Settings**

The image's page shows its license in plain terms, like whether it allows commercial use or needs credit.

Turn on **Embed License** to also write the license into the image file's metadata, so it stays with the image wherever it goes.

## Alt Text and Tags

- **Alt text** describes the image for screen readers and search engines. It's also searchable, and used when you copy an embed code
- **Tags** group related images, so you can filter and search by them. An image can have up to 20

Change both any time with **Edit Info**. See [Organization](/usage/ui/organization) for more on tags.

## Strip Metadata

Photos often carry hidden EXIF data, like the camera, the time, and the GPS location they were taken. **Strip Metadata** removes it on upload, and it's on by default.

> [!WARNING]
> This currently only works for JPEG images. Other formats, like PNG, WebP and HEIC, are stored with their metadata intact, so remove it yourself before uploading if it matters.

## Preserve Extension

Keeps the file extension, like `.jpg`, in the image's filename and URL. It's on by default.

## NSFW

Marks an image as explicit. Explicit images aren't allowed unless your instance has turned them on, so this option is usually greyed out.

## Encrypt at Rest

Encrypts the image file in storage, so it can't be read even with direct access to the storage bucket. It needs encryption set up first, in **Settings → Image Encryption**.

There are a few trade-offs:

- Encrypted images can't be resized or converted, so you only get the original
- Their links need a time-limited access token, which you can generate from the image's page

See [Encryption](/deploy/config/encryption) for how it works under the hood.

## Changing Options Later

| Option                                   | Can change after upload?   |
| ---------------------------------------- | -------------------------- |
| Visibility, alt text, tags               | Yes, with **Edit Info**    |
| Expiration                               | Yes, from the image's page |
| Album                                    | Yes, with **Move**         |
| License, metadata, extension, encryption | No, they're set on upload  |
