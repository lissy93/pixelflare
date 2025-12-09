---
title: Checking Logs
description: How to check logs for different Pixelflare components
---


### Worker Logs

```
npx wrangler tail --config ./packages/api/wrangler.production.toml 
```

### Frontend Logs

```
wrangler pages deployment tail
```

### Client Logs
1. Open browser devtools (<kbd>F12</kbd>)
2. Go to Console tab
3. Refresh the page to see logs
