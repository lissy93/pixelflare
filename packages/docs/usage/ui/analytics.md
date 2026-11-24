---
title: Analytics
description: See how your images are used in Pixelflare, with requests, bandwidth, top images, countries, referrers and storage over time
head:
  - - meta
    - name: keywords
      content: image analytics, cdn analytics, bandwidth usage, image views, referrers, image statistics, storage usage
---

# Analytics

Open **Stats** in the sidebar to see how your images are being used. Pick a period of **7**, **30** or **90 days** at the top.

> [!NOTE]
> Analytics needs to be turned on for your instance. If it isn't, you'll see a notice instead, and instance owners can enable it in [Analytics](/deploy/config/analytics).

## The Dashboard

The dashboard starts with your totals for the period:

- **Total Requests**, how many times your images were loaded
- **Total Bandwidth**, how much data was served
- **Images Served**, how many different images were requested
- **Storage Used**, how much space your images take up

Below that are charts of your traffic over time, where in the world requests came from, which sites they came from, your top albums, and how requests split across albums and sizes.

## Going Deeper

Each part of the dashboard has its own page, with more detail:

| Page          | What it shows                                                 |
| ------------- | ------------------------------------------------------------- |
| **Requests**  | Requests and bandwidth over time                              |
| **Images**    | Your most requested images                                    |
| **Albums**    | Your busiest albums                                           |
| **Countries** | Where your requests come from                                 |
| **Referrers** | Which websites your images are loaded on                      |
| **Variants**  | Which sizes and formats get used, and the bandwidth they save |
| **Flows**     | How requests split across albums, images and sizes            |
| **Storage**   | How your library's size and image count have grown            |
| **Activity**  | Changes to your library over time, like uploads and deletions |

## Stats for One Image

Every image's page has its own **Usage Stats** section, with its requests, bandwidth, top countries and which sizes are used. On the **Images** page, the **Details** view also shows each image's requests and bandwidth, so you can compare them at a glance.

## Stats for One Country or Site

Click a country on the map or in the **Countries** list, or a site in **Referrers**, to open its own page. It shows that country or site's requests, bandwidth and share of your traffic, how they compare with the previous period, and a daily chart. A site's page also lists the pages on it that load your images, if there's more than one.

## Good to Know

- An image needs a few days of traffic before its own stats fill in
- Pixelflare counts requests, not people. For each request it records the image, size, format, country and referring site, but never IP addresses, and it uses no cookies
- Smaller sizes, like `w512`, load faster and use less bandwidth than the original, and the **Variants** page shows how much they're saving you
