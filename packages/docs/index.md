---
layout: home

hero:
  name: "PixelFlare"
  text: "Self-hosted image CDN"
  tagline: Deploy your own Imgur alternative on Cloudflare
  actions:
    - theme: brand
      text: Get Started
      link: /deploy/quick-start
    - theme: alt
      text: View Features
      link: /overview/features
    - theme: alt
      text: GitHub
      link: https://github.com/lissy93/pixelflare

# features:
#   - icon: 🚀
#     title: Easy to Deploy
#     details: Get up and running in 30 minutes with Terraform automation. Fork, configure, and deploy to Cloudflare's edge network.
#     link: /deploy/quick-start

#   - icon: ⚡
#     title: Built on Cloudflare
#     details: Leverages Workers, R2, D1, KV, and Queues for global edge performance with generous free tiers.
#     link: /overview/features

#   - icon: 🎨
#     title: On-demand Transformations
#     details: Automatic image resizing, format conversion, and responsive variants. Serve optimized images without pre-processing.
#     link: /deploy/config/transformations

#   - icon: 📦
#     title: Modern Stack
#     details: SvelteKit frontend, Hono API, TypeScript throughout, with GitHub SSO authentication via Cloudflare Access.
#     link: /develop/architecture

#   - icon: 🔒
#     title: Secure & Private
#     details: You own your data. Built-in rate limiting, Turnstile protection, audit logging, and WAF integration.
#     link: /legal/security

#   - icon: 📊
#     title: Analytics & Insights
#     details: Track bandwidth, views, geographic distribution, and referrers. Per-image and per-user analytics dashboards.
#     link: /usage/ui/analytics

#   - icon: 🎯
#     title: Developer Friendly
#     details: Comprehensive REST API, structured logging, error handling utilities, and extensive documentation.
#     link: /usage/api

#   - icon: 🌍
#     title: CDN at the Edge
#     details: Global edge delivery for fast image loading anywhere. Custom domains and permanent URLs for your images.
#     link: /usage/cdn

#   - icon: 🤖
#     title: AI-Powered
#     details: Automatic content classification, NSFW detection, and semantic search capabilities.
#     link: /deploy/config/ai-classification

#   - icon: 💰
#     title: Cost Effective
#     details: Most deployments fit entirely within Cloudflare's free tier. No surprise bills, pay only for what you use.
#     link: /deploy/

#   - icon: 🛠️
#     title: Highly Configurable
#     details: Feature flags, usage limits, custom domains, queues, and more. Configure exactly what you need.
#     link: /deploy/config/turnstile

#   - icon: 📚
#     title: Open Source
#     details: MIT licensed. Fork it, modify it, contribute back. Full transparency and community-driven development.
#     link: /legal/license
---

## Why Pixelflare?

Pixelflare was built to solve the common problems with existing image hosting solutions.

- 😔 Free services compress and delete images
- 😔 Commercial CDNs are expensive and inflexible
- 😔 S3-style storage lacks transformations and UX
- 😔 Self-hosted options require complex infrastructure

PixelFlare gives you the best of all worlds:
- ☺️ Permanent image hosting
- ☺️ Super-fast global CDN delivery
- ☺️ Automatic transformations
- ☺️ Nice clean web UI

...and all while keeping costs minimal and giving you full control over your images and data

## Quick Start

```bash
# Fork and clone
git clone https://github.com/lissy93/pixelflare.git
cd pixelflare

# Install dependencies
pnpm install

# Setup environment
pnpm setup
# Then, edit .env with your CF credentials and config

# Start dev server
pnpm dev

# Run tests
pnpm test

# Deploy 
pnpm deploy
```

[Full deployment guide →](/deploy/quick-start)


## Contents

<script setup>
import PageList from './.vitepress/components/PageList.vue'
</script>

<PageList />
