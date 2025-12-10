---
title: Authentication
description: Configure authentication for Pixelflare CDN
mermaid: true
---

# Authentication

Setup and configure authentication for Pixelflare CDN deployments, using a provider of your choice.

Pixelflare supports the following authentication methods:
- [Cloudflare Zero Trust](#cloudflare-zero-trust) - Cloudflare's built-in enterprise identity + access management
- [OAuth](#oauth) - Direct OAuth integration using Auth.js
- [No Authentication](#no-authentication) - Disable authentication entirely
- [Mock Authentication](#mock-authentication) - For local development only

For a list of supported identity providers, see [Supported Identity Providers](#supported-identity-providers) section below.

---

## Cloudflare Zero Trust

We've got built-in support for Cloudflare Zero Trust authentication. It's the easiest to setup and is fully managed with Terraform; all you need to do is create and OAuth app (using a provider of your choice), add it to Cloudflare, and then set the `AUTH_MODE=cloudflare` env var.

### 1. Create Cloudflare Access Application

1. Go to [Cloudflare Zero Trust Dashboard](https://one.dash.cloudflare.com/)
2. Navigate to Access → Applications, and click Add an application → Self-hosted
4. Configure your application, with a name, session duration, and your domain

### 2. Configure an Identity Provider
> In this example, we'll use GitHub, but you can choose any [supported identify provider](#supported-#identity-providers)

1. Log into GitHub, go to Settings → Developer settings → [OAuth Apps](https://github.com/settings/applications/new)
2. Create a new app, give it a name, and then set:
   - Homepage URL: `https://YOUR_TEAM.cloudflareaccess.com`
   - Authorization callback URL: `https://YOUR_TEAM.cloudflareaccess.com/cdn-cgi/access/callback`
3. Create a new Client ID and Client Secret from your GitHub app, and make note of it

Then

1. Head back to your Zero Trust Dashboard, go to Settings → Authentication
2. Click Add new under Login methods, and choose your provider (like GitHub)
5. Paste in your Client ID and Client Secret, and save

### 3. Add Access Policy

This is where you specify who will be able to access your app.
It could be everyone, just users from a specific domain, specific IP addresses, or just you.

1. In your Access application, go to Policies tab
2. Click Add a policy
3. Configure policy, with a name, an action (like include) and then choose your criteria
4. And save the policy

### 4. Add the Variables

Finally, you need to tell Pixelflare to use Cloudflare Access for authentication.
Add this to your env vars: 

```bash
AUTH_MODE=cloudflare
```

#### Supported Identity Providers
- Azure AD
- Centrify
- Facebook
- GitHub
- Google Workspace
- Google
- LinkedIn
- Okta
- OneLogin
- OpenID Connect
- PingOne
- SAML
- Yandex

### How It Works

Once Cloudflare Access is configured (see Prerequisites above):

- User visits your Pixelflare application
- Cloudflare Access intercepts the request and validates authentication
- User logs in with GitHub (or configured identity provider) if not already authenticated
- Cloudflare Access issues a JWT token in the `Cf-Access-Jwt-Assertion` header
- Pixelflare API verifies the JWT signature using Cloudflare's public certs
- User identity is extracted from JWT claims and a unique `owner` ID is generated
- All subsequent requests are automatically authenticated via the JWT token

---

## OAuth

Cloudflare Zero Trust is great, and it's the easiest. But it limits you to 100 MAU on free plans.
So, you can also configure Pixelflare with your OAuth providers directly.
We use [Auth.js](https://authjs.dev/) under the hood to handle OAuth flows, session management, and secure cookie storage.

### 1. Generate Auth Secret

You'll need to generate a secure random secret for JWT encryption. You can do this with:

```bash
openssl rand -base64 32
```

### 3. Set Environment Variables

**Development** (`.env`):
```bash
# Required
AUTH_MODE=authjs
AUTH_SECRET=your-generated-secret-from-step-2
GITHUB_OAUTH_CLIENT_ID=your-development-github-client-id
GITHUB_OAUTH_CLIENT_SECRET=your-development-github-client-secret
```

### How It Works

- User clicks "Sign in with GitHub" on login page
- User is redirected to GitHub OAuth authorization
- After approval, GitHub redirects to `/auth/callback/github`
- Auth.js exchanges code for access token
- User is automatically provisioned with owner ID based on GitHub username or email
- Session is stored as encrypted JWT in secure, httpOnly cookie
- Cookie name changes based on environment:
  - Development: `authjs.session-token`
  - Production: `__Secure-authjs.session-token` (requires HTTPS)

---

## No Authentication

You can disable all authentication entirely for single-user instances where you've got other access controls in place.

```bash
AUTH_MODE=none
```

> [!WARNING]
> It is up to you to lock-down your instance, and implement your own appropriate access controls

---

## Mock Authentication

For local development, it might be easier to not have any auth, so you can easily inspect requests

```bash
ENVIRONMENT='development'
AUTH_MODE='mock'
```

> [!WARNING]
> Don't enable mock authentication in production or public environments

---

## Supported Identity Providers


| Provider                               | OAuth   | Cloudflare Zero |
| -------------------------------------- | :-----: | :-------------: |
| **Apple**                              |    ✅    |        ❌        |
| **Atlassian**                          |    ✅    |        ❌        |
| **Auth0**                              |    ✅    |       *️⃣       |
| **Authentik**                          |    ✅    |       *️⃣       |
| **Azure Active Directory (incl. B2C)** |    ✅    |        ✅        |
| **Amazon Cognito**                     |    ✅    |       *️⃣       |
| **Discord**                            |    ✅    |        ❌        |
| **Facebook**                           |    ✅    |        ✅        |
| **GitHub**                             |    ✅    |        ✅        |
| **GitLab**                             |    ✅    |       *️⃣       |
| **Google**                             |    ✅    |        ✅        |
| **Instagram**                          |    ✅    |        ❌        |
| **Keycloak**                           |    ✅    |       *️⃣       |
| **LinkedIn**                           |    ✅    |        ✅        |
| **Okta**                               |    ✅    |        ✅        |
| **OneLogin**                           |    ✅    |        ✅        |
| **Patreon**                            |    ✅    |        ❌        |
| **PingOne / Ping Identity**            |    ❌    |        ✅        |
| **Reddit**                             |    ✅    |        ❌        |
| **Salesforce**                         |    ❌    |       *️⃣       |
| **Slack**                              |    ✅    |        ❌        |
| **Twitter (v2 OAuth)**                 |    ✅    |        ❌        |
| **Yandex**                             |    ✅    |        ✅        |
| **Zoom**                               |    ✅    |       *️⃣       |


<small>Legend: ✅ Supported | ❌ Not Supported | *️⃣ Supported Indirectly</small>

Note:
- GitLab, Salesforce, Zoom, Keycloak, Authentik, WorkOS and BoxyHQ SAML are supports on indirectly Cloudflare via SAML
- Auth0, Amazon Cognito, Keycloak, Authentik, WorkOS as well as other providers are supported on Cloudflare via OIDC
- Some auth providers are untested, and may/probably will require additional configuration, within the app and Cloudflare

---

## Security Best Practices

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

---

## Architecture Deep Dive

### OAuth Flow

```mermaid
sequenceDiagram
    participant Browser
    participant App Server
    participant Auth Server (GitHub)
    Note left of Browser: User clicks on "Sign in"
    Browser->>App Server: GET<br/>"api/auth/signin"
    App Server->>App Server: Computes the available<br/>sign in providers<br/>from the "providers" option
    App Server->>Browser: Redirects to Sign in page
    Note left of Browser: Sign in options<br/>are shown the user<br/>(GitHub, Twitter, etc...)
    Note left of Browser: User clicks on<br/>"Sign in with GitHub"
    Browser->>App Server: POST<br/>"api/auth/signin/github"
    App Server->>App Server: Computes sign in<br/>options for GitHub<br/>(scopes, callback URL, etc...)
    App Server->>Auth Server (GitHub): GET<br/>"github.com/login/oauth/authorize"
    Note left of Auth Server (GitHub): Sign in options<br> are supplied as<br/>query params<br/>(clientId, <br/>scope, etc...)
    Auth Server (GitHub)->>Browser: Shows sign in page<br/>in GitHub.com<br/>to the user
    Note left of Browser: User inserts their<br/>credentials in GitHub
    Browser->>Auth Server (GitHub): GitHub validates the inserted credentials
    Auth Server (GitHub)->>Auth Server (GitHub): Generates one time access code<br/>and calls callback<br>URL defined in<br/>App settings
    Auth Server (GitHub)->>App Server: GET<br/>"api/auth/github/callback?code=123"
    App Server->>App Server: Grabs code<br/>to exchange it for<br/>access token
    App Server->>Auth Server (GitHub): POST<br/>"github.com/login/oauth/access_token"<br/>{code: 123}
    Auth Server (GitHub)->>Auth Server (GitHub): Verifies code is<br/>valid and generates<br/>access token
    Auth Server (GitHub)->>App Server: { access_token: 16C7x... }
    App Server->>App Server: Generates session token<br/>and stores session
    App Server->>Browser: You're now logged in!
```

### Cloudflare Zero Access Flow


```mermaid
sequenceDiagram
    participant U as User Browser
    participant CF as Cloudflare Access (Zero Trust)
    participant IdP as Identity Provider (IdP)
    participant APP as Origin App / Service

    %% 1. Initial request
    U->>CF: HTTPS request to protected app URL
    CF->>CF: Check Access policy for requested app

    alt Has valid CF Access token cookie
        CF->>CF: Validate token (signature, expiry, policy)
        alt Token valid and allowed
            CF->>APP: Forward HTTP request with CF-Access-* headers
            APP-->>CF: HTTP response
            CF-->>U: Response to user
        else Token invalid/expired
            CF->>U: Redirect to IdP / Access login
        end
    else No Access token
        CF->>U: Redirect to IdP / Access login
    end

    %% 2. Authentication with IdP
    U->>IdP: OpenID Connect / SAML auth request (via redirect)
    IdP->>U: Login form (username/password, MFA, etc.)
    U->>IdP: Submit credentials + MFA
    IdP->>IdP: Authenticate user & build identity claims
    IdP-->>U: Redirect with auth code / assertion

    %% 3. Cloudflare validates and issues Access token
    U->>CF: Send auth code/assertion to callback URL
    CF->>IdP: Back-channel token/metadata validation
    IdP-->>CF: Token introspection / user claims
    CF->>CF: Evaluate Access policies (groups, emails, device posture)
    alt Policy allows access
        CF->>U: Set CF_Authorization / CF-Access-Token cookie (JWT)
        CF->>APP: Forward original HTTP request with identity headers
        APP-->>CF: HTTP response
        CF-->>U: Response to user
    else Policy denies access
        CF-->>U: Access denied (403 / policy error page)
    end

    %% 4. Subsequent requests
    loop Subsequent requests until token expiry
        U->>CF: HTTP request with CF-Access cookie
        CF->>CF: Validate token & policy
        CF->>APP: Forward request with CF-Access-* headers
        APP-->>CF: HTTP response
        CF-->>U: Response
    end
```



### JWT Verification

**Cloudflare Zero Trust**:
- JWT in `Cf-Access-Jwt-Assertion` header or `CF_Authorization` cookie
- Fetches verification certs from `CF_ACCESS_CERTS_URL`
- Verifies signature using RS256 algorithm
- Validates audience claim matches `CF_ACCESS_AUD`
- Validates expiration and not-before claims
- Caches certs for 60 minutes

**Auth.js**:
- JWT in `authjs.session-token` cookie (`__Secure-authjs.session-token` in production)
- Decrypts using `AUTH_SECRET` and cookie name as salt
- Validates expiration (7-day default)
- Extracts user email and session ID
- No external cert fetching (symmetric encryption)

### Cookie Security

**Development**:
```
authjs.session-token: HttpOnly, SameSite=Lax, Path=/
authjs.csrf-token: SameSite=Lax, Path=/ (readable by JavaScript)
```

**Production**:
```
__Secure-authjs.session-token: HttpOnly, Secure, SameSite=Lax, Path=/
__Host-authjs.csrf-token: Secure, SameSite=Lax, Path=/ (readable by JavaScript)
```

**Cookie Prefixes**:
- `__Secure-`: Requires `Secure` flag (HTTPS only)
- `__Host-`: Requires `Secure` flag + `Path=/` + no `Domain` attribute (prevents subdomain attacks)

### CSRF Protection

Auth.js requires CSRF tokens for all state-changing operations:

1. Frontend fetches CSRF token from `/auth/csrf`
2. CSRF token stored in `authjs.csrf-token` cookie (readable by JavaScript)
3. Form submission includes CSRF token as form field or header
4. Backend validates token matches cookie value
5. Prevents cross-site request forgery attacks

**Login Flow**:
```
1. User visits /login
2. Page fetches /auth/csrf, stores token in cookie
3. User clicks "Sign in with GitHub"
4. Form POSTs to /auth/signin/github with CSRF token
5. Backend validates CSRF, redirects to GitHub OAuth
6. After OAuth, user redirected to /app
```

**Logout Flow**:
```
1. User clicks logout
2. Frontend fetches fresh /auth/csrf token
3. Sends POST to /auth/signout with token
4. Backend validates CSRF, clears session cookie
5. Frontend clears local state and redirects to homepage
```


---

## Troubleshooting

### "Authentication not configured" Error

**Cause**: Missing `AUTH_SECRET` when using Auth.js mode.

**Solution**:
```bash
openssl rand -base64 32
npx wrangler secret put AUTH_SECRET
```

### "Invalid JWT signature" Error (Cloudflare Access)

**Cause**: Incorrect `CF_ACCESS_CERTS_URL` or `CF_ACCESS_AUD`.

**Solution**:
1. Verify team name in certs URL: `https://YOUR_TEAM.cloudflareaccess.com/cdn-cgi/access/certs`
2. Verify audience tag in Zero Trust Dashboard under application overview
3. Check Workers logs for detailed JWT validation errors: `npx wrangler tail`

### "MissingCSRF" Error (Auth.js)

**Cause**: CSRF token not properly fetched or expired.

**Solution**:
- Ensure login page fetches `/auth/csrf` before form submission
- Check browser console for CORS errors
- Verify `credentials: 'include'` in fetch requests
- Clear browser cookies and try again

### Login Redirects to Homepage Instead of App

**Cause**: Redirect callback not configured in Auth.js.

**Solution**: Already fixed in code - redirects to `/app` after successful authentication.

### API Key Returns 401 Unauthorized

**Cause**: Invalid API key, expired, or revoked.

**Solution**:
1. Verify API key is correct (check for typos)
2. Check expiration date in dashboard
3. Verify key has required scopes for operation
4. Check IP whitelist if configured
5. Generate new API key if needed

### "Not authenticated" on /_auth-check

**Cause**: Session cookie missing or invalid.

**Solution**:
1. Check browser cookies for `authjs.session-token` or `CF_Authorization`
2. Verify `AUTH_MODE` is set correctly
3. For Cloudflare Access, ensure user passed Zero Trust authentication
4. For Auth.js, ensure user logged in through `/login`
5. Check Workers logs for detailed authentication errors

### CORS Errors on Auth Requests

**Cause**: Frontend and API on different origins without proper CORS configuration.

**Solution**:
- Development: Ensure `VITE_API_URL=http://localhost:8787` in frontend `.env`
- Production: Ensure API is served from `/api` path or `APP_HOST` is configured correctly
- Check API CORS middleware allows frontend origin


---

## Additional Resources

- [Cloudflare Zero Trust Documentation](https://developers.cloudflare.com/cloudflare-one/)
- [Auth.js Documentation](https://authjs.dev/)
- [GitHub OAuth Apps](https://docs.github.com/en/developers/apps/building-oauth-apps)
- [Cloudflare Workers Secrets](https://developers.cloudflare.com/workers/configuration/secrets/)
- [OWASP Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html)
