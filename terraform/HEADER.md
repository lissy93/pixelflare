---
title: Terraform Configuration Reference
description: Complete Terraform variable and output reference for Pixelflare deployment
priority: 60
---

# Terraform Configuration Reference

This page provides a complete reference for all Terraform variables and outputs used in Pixelflare's infrastructure configuration.

## Overview

Pixelflare's Terraform configuration deploys a complete image CDN on Cloudflare's infrastructure. The configuration is modular, allowing you to enable or disable features based on your requirements.

## Using This Reference

- **Required variables** must be provided for deployment
- **Optional variables** have sensible defaults and can be customized
- **Outputs** provide important values needed for configuration and deployment
- All secrets are auto-generated if not provided

## Quick Start

Minimum required variables for deployment:

```hcl
cloudflare_account_id = "your-account-id"
cloudflare_api_token  = "your-api-token"
domain                = "example.com"
```

For a complete deployment example, see the [Manual Deployment Guide](/deploy/manual).

---
