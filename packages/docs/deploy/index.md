---
title: Deployment Overview
description: Get started deploying Pixelflare to Cloudflare
order: 1
priority: 1
featured: true
head:
  - - meta
    - name: keywords
      content: deployment, cloudflare deployment, image cdn deployment, pixelflare setup, infrastructure as code, terraform
  - - meta
    - property: og:title
      content: Deployment Overview - Pixflare Documentation
  - - meta
    - property: og:description
      content: Deploy your own image CDN on Cloudflare's edge network with automated Terraform scripts in 30 minutes
---

# Deployment

Deploy your own high-performance, globally distributed Pixelflare CDN instance on Cloudflare's edge network

---

## Get Started

The infrastructure might seem complex, but deployment is quite simple, and is managed using a set of automated scripts (primarily Terraform, Wrangler and a tiny bit of bash to glue things together).

### Deployment Requirements

Before you begin, you'll need:
- <span class="check">✓</span> A Cloudflare account, a domain, and a Cloudflare API token
- <span class="check">✓</span> A fork of the Pixelflare repo (cloned, with dependencies installed)
- <span class="check">✓</span> Git, Terraform, Node, pnpm, wrangler and Make installed


### Deployment Methods

You've got several deployment options:
1. [Automated 1-script deployment](/deploy/automated-deployment) <span class="chip chip-success">Recommended</span>
2. [Manual deployment via Cloudflare UI](/deploy/manual)
3. [CI deployment via GitHub Actions](/deploy/github-actions)

---

## Deployment Process

0. Ensure all prerequisites are met
1. Fork, clone, cd the repo and install dependencies
2. Generate tokens and secrets, and configure the env vars
3. Run the deployment command for your chosen method (see diagram below)
4. Login and start using your new Pixelflare instance!
5. (Optional) configure advanced settings and features


This part might look like a lot, but once you've set your variables everything all handled automatically by the `make deploy` command

![pixelflare-deployment-steps](https://pixelflare.cc/alicia/diagrams/pixelflare-deployment-summary-dark)

---

## Post-Deployment Configuration
After your instance is deployed, it is all ready to go! But there's some extra features you can enable and some settings you can tweak to make it perfect for you!

- [Authentication](./config/authentication) - Configure Cloudflare Zero Trust, OAuth, or no-auth mode
- [Image Transformations](./config/transformations) - On-the-fly image resizing and optimization
- [Queues](./config/queues) - Async processing for variants, backups, and custom domains
- [Rate Limiting](./config/rate-limiting) - Prevent API abuse with configurable limits
- [Usage Limits](./config/usage-limits) - Enforce per-user upload quotas
- [Turnstile](./config/turnstile) - Bot protection with Cloudflare's invisible CAPTCHA
- [AI Classification](./config/ai-classification) - Automatic image tagging and captioning
- [Semantic Search](./config/semantic-search) - AI-powered natural language image search
- [Analytics](./config/analytics) - Let users track their CDN usage and bandwidth
- [Audit Log](./config/audit-log) - Compliance and security audit logging
- [S3 Backups](./config/s3-backups) - Automatic sync to external S3-compatible storage
- [Custom Domains](./config/custom-domains) - Let users serve images from their own subdomains
- [Encryption](./config/encryption) - End-to-end encryption for sensitive images

---

## About

Pixelflare is an open source, self-hostable Imgur alternative, built for speed, scalability and ease of use.
It comes bundled with an intuitive web UI, powerful REST API, as well as optional features for everything an image CDN could ever need!

### Why Cloudflare?

Pixelflare is built and designed to run on Cloudflare's global edge network. 

This was done because Cloudflare offers the cheapest and most scalable fast serverless platform currently available. We use D1, R2, Workers, Pages, KV, Zero Trust along with Cloudflare domains, WAF, SSL, log services and more.

### Managed Instance
If you don't want to self-host, you can use our managed Pixelflare instance at [pixelflare.cc](https://pixelflare.cc). It comes with a free tier forever, and paid plans for higher usage. The paid tiers are sold at cost-price, so only cover the running cost and Cloudflare fees. You won't ever find a better deal for an image CDN!

### Support Us

Pixelflare was able to be developed and open sourced, thanks to the support of our amazing GitHub Sponsors.

The development of Pixelflare was made possible by the generous support of our GitHub Sponsors.
If you find Pixelflare useful, please consider sponsoring us on [GitHub Sponsors](https://github.com/sponsors/lissy93). 

---

## Facing Issues?

See our [Resolving Issues](/deploy/resolving-issues/) docs for help.

---

## All Deployment Topics

<script setup>
import SectionIndex from '../.vitepress/components/SectionIndex.vue'
</script>

<SectionIndex section="deploy" />
