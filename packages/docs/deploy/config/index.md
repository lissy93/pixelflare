---
title: Configuration
description: Configure Pixelflare features and options
---

# Configuration

<UnderDevelopment />

Configure Pixelflare's optional features and settings.

## Environment Variables

All configuration is done via environment variables and Terraform variables. See the individual pages below for details.

## Available Configurations

### Security

- [Turnstile](/deploy/config/turnstile) - Bot protection
- [Authentication](/deploy/config/authentication) - Cloudflare Zero Trust, OAuth, and more

### Features

- [Image Transformations](/deploy/config/transformations) - Resizing and optimization
- [AI Classification](/deploy/config/ai-classification) - Automatic tagging
- [Custom Domains](/deploy/config/custom-domains) - User subdomains

### Infrastructure

- [Queues](/deploy/config/queues) - Async processing
- [Analytics](/deploy/config/analytics) - Usage tracking
- [Logging](/deploy/config/logging) - Application logs

### Limits & Protection

- [Rate Limiting](/deploy/config/rate-limiting) - API throttling
- [Usage Limits](/deploy/config/usage-limits) - Quota management

### Access & API

- [API Access](/deploy/config/api-access) - API keys
- [Audit Log](/deploy/config/audit-log) - Activity tracking

## Environment Variables Reference

For a complete list of environment variables, see the [ENVIRONMENT_VARIABLES.md](https://github.com/lissy93/pixelflare/blob/main/docs/ENVIRONMENT_VARIABLES.md) file in the repository.
