---
title: Mock Authentication
description: Enable mock authentication for local development and testing without real auth
head:
  - - meta
    - name: keywords
      content: mock authentication, development, testing, local development, dev mode
  - - meta
    - property: og:title
      content: Mock Authentication - Pixflare Documentation
  - - meta
    - property: og:description
      content: Setup mock authentication for local development and testing environments
---

# Mock Authentication

For local development, it might be easier to not have any auth, so you can easily inspect requests

```bash
ENVIRONMENT='development'
AUTH_MODE='mock'
```

> [!WARNING]
> Don't enable mock authentication in production or public environments
