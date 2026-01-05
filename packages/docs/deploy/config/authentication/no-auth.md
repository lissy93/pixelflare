---
title: No Authentication
description: Disable authentication for single-user Pixelflare CDN deployments
head:
  - - meta
    - name: keywords
      content: no authentication, disabled auth, single-user, development mode, unsecured instance
  - - meta
    - property: og:title
      content: No Authentication - Pixflare Documentation
  - - meta
    - property: og:description
      content: Disable authentication for single-user CDN deployments or development environments
---

# No Authentication

You can disable all authentication entirely for single-user instances where you've got other access controls in place.

```bash
AUTH_MODE=none
```

> [!WARNING]
> It is up to you to lock-down your instance, and implement your own appropriate access controls
