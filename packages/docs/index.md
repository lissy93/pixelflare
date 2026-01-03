---
layout: home

hero:
  name: 'Pixelflare'
  text: 'The self-hosted CDN'
  tagline: Deploy your own Imgur alternative on Cloudflare
  actions:
    - theme: brand
      text: Deploy!
      link: /deploy/automated-deployment
    - theme: alt
      text: Learn more
      link: /overview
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
</style>
