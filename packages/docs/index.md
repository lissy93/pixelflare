---
layout: home
title: Pixelflare Docs
titleTemplate: Self-Hosted Image CDN on Cloudflare
description: Docs for Pixelflare, the open source image CDN you host on Cloudflare. Deploy, configure and use your own Imgur alternative, or build on it.
head:
  - - meta
    - property: og:title
      content: Pixelflare Docs - Self-Hosted Image CDN on Cloudflare

hero:
  name: 'Pixelflare'
  text: 'The self-hosted CDN'
  tagline: Deploy your own Imgur alternative on Cloudflare
  actions:
    - theme: brand
      text: Deploy!
      link: /deploy
    - theme: alt
      text: Managed App
      link: https://pixelflare.cc/app
    - theme: alt
      text: API Docs
      link: https://pixelflare.cc/api/v1/docs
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

<script setup>
  import Features from './.vitepress/components/Features.vue'
  import PageList from './.vitepress/components/PageList.vue'
  import DocSectionCards from './.vitepress/components/DocSectionCards.vue'
</script>

<section class="card">

## Why Pixelflare?

Our goal was to build a high-performance, free/cost-effective, self-hosted image CDN that anyone can deploy and use very easily

<div class="why-block">
  <div class="left">
    <span>Existing image hosting solutions have some issues</span>
    <ul>
      <li>😔 Free services compress and delete images</li>
      <li>😔 S3-style storage lacks transformations and UX</li>
      <li>😔 File storage options are slow to load images</li>
      <li>😔 Commercial CDNs are expensive and inflexible</li>
      <li>😔 Self-hosted options require complex infrastructure</li>
      <li>😔 Existing options don't give you total control over data</li>
    </ul>
  </div>
  <div class="right">
    <span>Pixelflare was built to fix these</span>
    <ul>
      <li>☺️ Permanent image hosting</li>
      <li>☺️ Automatic resizing and transforms</li>
      <li>☺️ Ultra-fast global CDN delivery</li>
      <li>☺️ Super cheap to run</li>
      <li>☺️ Nice clean web UI</li>
      <li>☺️ Full REST API access</li>
    </ul>
  </div>
</div>

But we went further, to make it the most complete self-hosted image CDN solution available...
<Features />

</section>

<DocSectionCards />

<section class="card">

## Quick Start

> [!TIP] Tip: Own the code. Fork the repo.
> Fork the repo, so that you have your own personal copy (to keep forever 💚).
> It'll make it easier for you to keep track of your changes 🙂<br>
> Just update the username in the instructions below (from `lissy93` to your GitHub username)

### Dev Setup

```bash
git clone https://github.com/lissy93/pixelflare.git
cd pixelflare
pnpm install
pnpm setup:local
pnpm dev
```

[Full development guide →](/develop/)

### Prod Deploy

```bash
# Step 1: Add your environment variables
vi .env
# Step 2: Deploy everything to Cloudflare
make deploy
```

[Full deployment guide →](/deploy/)

</section>

<section class="card">

## Documentation Contents

<PageList />

</section>

<section class="card">

## Support Us 💖

Pixelflare is free to use without restriction.<br>
All the code is open source, so you're also free to deploy your own instance,
as well as fork, modify and distribute the code in both private and commercial settings.

Running and maintaining Pixelflare does cost me a small amount of money each month,
so if you're finding the app or code useful,
consider [sponsoring me on GitHub](https://github.com/sponsors/lissy93) if you're able to.
Even just $1 or $2/month would be a huge help in supporting the ongoing project running costs.

Otherwise, there are other ways you can help out, like submitting or reviewing
a pull request to the GitHub repo or by sharing with your network.

But don't feel obliged to do anything, as this app (and all my other projects)
will always remain 100% free and open source,
and I will do my best to ensure the managed instances remain up and available
for as long as possible :)

<div class="sponsor-actions">
  <a href="https://github.com/sponsors/lissy93" target="_blank" rel="noopener noreferrer" class="sponsor-btn primary">💖 Sponsor on GitHub</a>
  <a href="overview/attributions" class="sponsor-btn secondary">🙏 View Sponsors & Attributions</a>
</div>

</section>

<style>
  .card {
    padding: 0 1.6rem;
    margin: 1.6rem 0;
    background: var(--vp-c-bg-soft);
    background: color-mix(in srgb, var(--vp-c-bg-soft), transparent 60%);
    border: 1px solid var(--vp-c-divider);
    border-radius: 0.5rem;
    h2 {
      margin-top: 0;
      border-top: 0;
    }
  }
  .why-block {
    display: flex;
    gap: 2rem;
    margin: 2rem 0;
    flex-wrap: wrap;
    .left, .right {
      flex: 1;
      background: var(--vp-c-bg-soft);
      border: 1px solid var(--vp-c-divider);
      padding: 1rem;
      border-radius: 0.5rem;
      ul {
        margin-top: 0.5rem;
        list-style: none;
        padding: 0;
        li {
          margin-bottom: 0.5rem;
        }
      }
    }
  }

  .sponsor-btn {
    display: inline-block;
    margin: 0 1rem 1rem 0;
    padding: 0.75rem 1.5rem;
    border-radius: 0.5rem;
    font-weight: 600;
    text-decoration: none;
    transition: all 0.2s ease;
    &.primary {
      background: var(--vp-c-brand-1);
      color: var(--vp-c-white);
      &:hover {
        background: var(--vp-c-brand-2);
        transform: translateY(-2px);
        color: var(--vp-c-white);
        text-decoration: none;
      }
    }
    &.secondary {
      background: var(--vp-c-bg-soft);
      border: 1px solid var(--vp-c-divider);
      color: var(--vp-c-text-1);
      &:hover {
        border-color: var(--vp-c-brand-1);
        transform: translateY(-2px);
        text-decoration: none;
      }
    }
  }
</style>
