---
title: Settings
description: A guide to every page in Pixelflare's settings, from your profile, theme and upload defaults to API keys, webhooks, custom domains and backups
head:
  - - meta
    - name: keywords
      content: pixelflare settings, api keys, webhooks, custom domain, image encryption, upload defaults, account settings
---

# Settings

Open **Settings** at the bottom of the sidebar. Every section has its own page, and the search box at the top finds any setting by name.

## Your Account

| Page               | What's there                                                                                                                |
| ------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| **Account**        | How you sign in, and the danger zone for closing your account                                                               |
| **Public Profile** | Whether your [public profile](/usage/ui/organization#your-public-profile) is visible, plus your display name, bio and links |
| **Billing**        | Your upload quota and storage use, and your plan, on instances with paid plans                                              |

## App Settings

**App Settings** is where you make the app your own:

- **Theme**, to pick a colour scheme
- **Language**, to use the app in your language
- **Accessibility**, with options like reduced motion, high contrast, larger text and a dyslexia-friendly font
- **Homepage Sections**, to choose what's on your dashboard

## Embed Settings

Controls how image pages look, and what you get when you copy a link:

- **Image View Mode**, the default layout for image pages
- **Embed URL Preferences**, whether links use the full path (`/you/album/photo.jpg`) or a short ID, and your custom domain if you have one
- **Enabled Embed Formats**, which formats appear under Embed Codes, like Markdown, HTML or BBCode
- **Saved Custom Variants**, the custom sizes and transforms you've saved for reuse

## Upload Settings

Defaults for each new upload, so you don't have to set them every time. These include the license, album, visibility and expiry, along with **Strip Metadata**, **Preserve Extension** and **Embed License in File**. See [Image Options](/usage/ui/image-options) for what each does.

You can also create **Custom Licenses** here, for terms the standard licenses don't cover.

## Image Encryption

Turns on encryption at rest, so you can [encrypt images](/usage/ui/image-options#encrypt-at-rest) as you upload them. Here you can also rotate your encryption key, and export a key bundle to decrypt your images offline.

> [!WARNING]
> Keep your key bundle and its passphrase somewhere safe. If you lose them, encrypted backups can't be recovered.

## Connecting Other Things

| Page                 | What it's for                                                                                                 |
| -------------------- | ------------------------------------------------------------------------------------------------------------- |
| **API keys**         | Create keys for the [API](/usage/api), scripts or the [MCP server](/usage/mcp), choosing what each can do     |
| **Webhooks**         | Get a request to your own URL when something happens, like an image being uploaded                            |
| **Custom domain**    | Serve your images from your own domain, like `cdn.example.com`                                                |
| **Data backup/sync** | Copy your images to your own S3-compatible storage every night, see [Data Management](/usage/data-management) |

On instances with paid plans, custom domains and backups need a paid plan.

## Records and Clean-up

| Page               | What it's for                                                                               |
| ------------------ | ------------------------------------------------------------------------------------------- |
| **Audit Log**      | A history of the changes made in your account, which you can filter and export as CSV       |
| **Deletion Tools** | Delete images in bulk, or close your account, see [Data Management](/usage/data-management) |

## About Your Instance

- **Status** shows whether everything's healthy, which features are turned on, when the scheduled jobs last ran, and Cloudflare's own status
- **About** shows details about this Pixelflare instance, and where to get support
