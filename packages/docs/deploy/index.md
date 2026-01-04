---
title: Deployment Overview
description: Get started deploying Pixelflare to Cloudflare
order: 1
head:
  - - meta
    - name: og:title
      content: Deploy Pixelflare
  - - meta
    - name: og:description
      content: Self-host your own image CDN on Cloudflare in 30 minutes
---

# Deployment Overview


### Intro
Pixelflare is built and designed to run on Cloudflare's global edge network. 

This was done because Cloudflare offers the cheapest and most scalable fast serverless platform currently available. We use D1, R2, Workers, Pages, KV, Zero Trust along with Cloudflare domains, WAF, SSL, log services and more.

The infrastructure might seem complex, but deployment is quite simple, and is managed using a set of automated scripts (primarily Terraform, Wrangler and a tiny bit of bash to glue things together).

### Deployment Methods

You've got several deployment options:
1. [Automated 1-script deployment](/deploy/automated-deployment) <span class="chip chip-success">Recommended</span>
2. [CI deployment via GitHub Actions](/deploy/github-actions)
3. [Manual deployment via Cloudflare UI](/deploy/manual)

### Deployment Process
0. Ensure all prerequisites are met
1. Fork, clone, cd the repo and install dependencies
2. Generate tokens and secrets, and configure the env vars
3. Run the deployment command (e.g. `make deploy`) for your chosen method
4. Login and start using your new Pixelflare instance!
5. (Optional) configure advanced settings and features

### Deployment Requirements

Before you begin, you'll need:
- <span class="check">✓</span> A Cloudflare account, a domain, and a Cloudflare API token
- <span class="check">✓</span> A fork of the Pixelflare repo (cloned, with dependencies installed)
- <span class="check">✓</span> Git, Terraform, Node, pnpm, wrangler and Make installed

### Deployment Configuration

You will [configure](http://localhost:5174/deploy/config/) your instance of Pixelflare using environmental variables, which can be set in your environment or in a `.env` file, according to the [ENV Schema](/deploy/reference/environment-variables).


---

## All Deployment Topics

<script setup>
import SectionIndex from '../.vitepress/components/SectionIndex.vue'
</script>

<SectionIndex section="deploy" />
