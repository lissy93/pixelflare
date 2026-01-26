---
title: What is Pixelflare?
description: A self-hosted image CDN built for Cloudflare. Host, manage, and deliver images at scale with your own Imgur-style platform. Free to start, cheap to scale.
priority: 5
featured: true
head:
  - - meta
    - name: keywords
      content: image CDN, self-hosted image hosting, Cloudflare CDN, Imgur alternative, image management, open source CDN
  - - meta
    - name: og:title
      content: Pixelflare - Self-Hosted Image CDN for Cloudflare
  - - meta
    - name: og:description
      content: Deploy your own Imgur alternative on Cloudflare. Free, fast, and fully under your control.
---

# What is Pixelflare?

Pixelflare is a self-hosted image CDN that can be deployed to Cloudflare's infrastructure.
Think of it as your own personal Imgur, except you own the data, control the features, and don't have to put up with dodgy adverts or surprise policy changes.

Upload images, organise them into albums, generate embed links, and serve them globally at lightning speed. It's properly optimised for performance, comes with a decent UI, and won't cost you an arm and a leg to run.

## Why bother?

Because relying on free image hosts is a gamble. They shut down, delete your files, compress your images to oblivion, or plaster them with ads. Commercial CDN services charge extortionate fees and make migration very hard. And self-hosting on basic object storage means you're stuck handling resizing, caching, and CDN configuration yourself.

Pixelflare gives you the best bits of all these approaches:

- **Own your images** - They live in your Cloudflare account, not someone else's
- **Proper fast** - Served from 300+ edge locations worldwide
- **Actually affordable** - Usually around £8-10/month for 100k images
- **No vendor lock-in** - Standard URLs, easy backups, simple migration

## What can it do?

<script setup>
import Features from '../.vitepress/components/Features.vue'
import SectionIndex from '../.vitepress/components/SectionIndex.vue'
</script>

<Features :showMore="false" />

[See the full feature list →](/overview/features)

## Two ways to use it

### Managed hosting (available now)

Sign up at [pixelflare.cc](https://pixelflare.cc) and start uploading immediately. Free tier to get started, then from $5/month for the full feature set. No deployment faff, no infrastructure headaches - just works.

Perfect if you want image hosting that doesn't require a computer science degree to set up.

### Self-hosted (in alpha)

Deploy your own instance to your Cloudflare account. Takes about 30 minutes with the automated setup scripts, then it's yours to run however you like.

[Get started with deployment →](/deploy/)

Perfect if you're technical, want complete control, or just enjoy deploying things because you can.

## What makes it different?

**Your images, your rules** - Unlike free image hosts that can delete your files or shut down overnight, your images are under your control. Optional off-site backups mean you're never locked in. Standard URL formats and custom domain support make migration trivial.

**Proper edge delivery** - Images served from 300+ locations worldwide, not just a single S3 bucket somewhere in Cardiff. Built-in transformations mean you can request specific sizes on-the-fly, saving bandwidth and speeding up your site. [See why Cloudflare's infrastructure is fastest →](/overview/why-cloudflare)

**Actually affordable** - Commercial CDNs charge hundreds once you scale. Basic object storage is cheap but you're stuck handling resizing, caching, and delivery yourself. Pixelflare gives you both for usually £8-10/month. [See detailed cost comparison →](/overview/cost-analysis)

**Clean, fast UI** - Upload by pasting images, dragging files, or importing URLs. Organise with albums and tags. Built-in editor for quick crops and filters. Real-time analytics to see what's being viewed. No clutter, no ads, just works.

**Open and honest** - 100% open source under MIT. Want to see how it works? [Check the code on GitHub](https://github.com/lissy93/pixelflare). Want to change something? Fork it. Want to deploy it commercially? Go ahead.

[See detailed comparison with alternatives →](/overview/comparison)

## Worth knowing

Pixelflare is built specifically for Cloudflare's platform - you won't be deploying this to AWS or Azure. [See why we chose Cloudflare →](/overview/why-cloudflare). The self-hosted route needs a bit of technical knowledge (comfortable with Git, Terraform, and reading docs).

For the managed version, you get enterprise-grade infrastructure without the enterprise headaches. For self-hosting, you get complete control and transparency, but you're responsible for keeping it running.

Video hosting isn't on the cards - this is for images. If you need a full digital asset management system with approval workflows and rights management, you'll want something else.

## Ready to give it a go?

<div class="cta-grid">
  <div class="cta-card">
    <h3>Try managed hosting</h3>
    <p>Sign up for early access to the hosted version. Free to start, cheap to scale.</p>
    <a href="https://pixelflare.cc" class="cta-button">Get early access →</a>
  </div>
  <div class="cta-card">
    <h3>Deploy your own</h3>
    <p>Clone the repo and deploy to your Cloudflare account in about 30 minutes.</p>
    <a href="/deploy/" class="cta-button">View deployment guide →</a>
  </div>
</div>

## Learn more

<SectionIndex section="overview" />

<style scoped>
.cta-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 1.5rem;
  margin: 2rem 0;
}

.cta-card {
  padding: 1.5rem;
  background: var(--vp-c-bg-soft);
  border: 1px solid var(--vp-c-divider);
  border-radius: 0.5rem;
  transition: all 0.2s ease;
}

.cta-card:hover {
  transform: translateY(-2px);
  border-color: var(--vp-c-brand-1);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.cta-card h3 {
  margin-top: 0;
  margin-bottom: 0.5rem;
  color: var(--vp-c-text-1);
  font-size: 1.2rem;
}

.cta-card p {
  margin-bottom: 1rem;
  color: var(--vp-c-text-2);
  line-height: 1.6;
}

.cta-button {
  display: inline-block;
  padding: 0.5rem 1rem;
  background: var(--vp-c-brand-1);
  color: var(--vp-c-bg);
  text-decoration: none;
  border-radius: 0.375rem;
  font-weight: 500;
  transition: all 0.2s ease;
}

.cta-button:hover {
  text-decoration: none;
  background: var(--vp-c-brand-2);
  transform: scale(1.025);
  color: var(--vp-c-bg);
}
</style>
