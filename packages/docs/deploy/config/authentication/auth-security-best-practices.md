---
title: Auth Security Best Practices
description: Security guidelines for authentication configuration in Pixelflare
head:
  - - meta
    - name: keywords
      content: security best practices, authentication security, api key security, oauth security, secret management, https
  - - meta
    - property: og:title
      content: Auth Security Best Practices - Pixflare Documentation
  - - meta
    - property: og:description
      content: Learn authentication security best practices for Pixelflare deployments including secret management and API key handling
---


# Auth Security Best Practices

### General

1. **Always use HTTPS in production** - Required for secure cookies (`__Secure-` and `__Host-` prefixes)
2. **Keep secrets secure** - Use Cloudflare Workers secrets or environment variables, never commit to git
3. **Rotate secrets regularly** - Change `AUTH_SECRET` and `API_HASH_SECRET` periodically
4. **Use minimum required scopes** - Grant API keys only the permissions they need
5. **Monitor authentication logs** - Enable audit logging to track authentication events

### Cloudflare Zero Trust

1. **Use Zero Trust Policies** - Implement granular access policies based on user identity
2. **Enable session recording** (optional) - Track user activities for security auditing
3. **Configure session duration** - Balance security and user experience
4. **Use email verification** - Require verified email addresses for access
5. **Enable MFA** - Require multi-factor authentication for sensitive operations

### Auth.js

1. **Use strong AUTH_SECRET** - Minimum 32 bytes of entropy (use `openssl rand -base64 32`)
2. **Protect OAuth secrets** - Store `GITHUB_OAUTH_CLIENT_SECRET` as Workers secret
3. **Configure OAuth scopes** - Request only required GitHub scopes
4. **Set appropriate session maxAge** - Default is 7 days, adjust based on security requirements
5. **Use production cookie prefixes** - `__Secure-` prefix requires HTTPS

### API Keys

1. **Set expiration dates** - API keys should have limited lifetimes
2. **Use IP whitelisting** - Restrict API key usage to known IP addresses
3. **Rotate keys regularly** - Replace API keys periodically, especially after team changes
4. **Delete unused keys** - Remove API keys that are no longer needed
5. **Monitor key usage** - Track `last_used_at` timestamps to identify inactive keys
