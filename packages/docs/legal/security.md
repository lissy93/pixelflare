---
title: Security
description: Security practices and vulnerability reporting
---

# Security

## Security Practices

PixelFlare implements several security measures:

### Authentication
- Cloudflare Access integration
- API key-based authentication
- Rate limiting

### Protection
- Cloudflare Turnstile anti-bot
- WAF integration
- Content Security Policy
- Security headers

### Data
- Encrypted data transmission (HTTPS)
- Secure token generation
- Input validation and sanitization
- SQL injection prevention via Drizzle ORM

### Audit
- Comprehensive audit logging
- API access tracking
- User action logging

## Your Responsibilities

As an operator, you should:

1. **Keep secrets secure** - Never commit secrets to git
2. **Rotate credentials** - Regularly rotate API keys
3. **Monitor access** - Review audit logs
4. **Update dependencies** - Keep packages up to date
5. **Backup data** - Maintain regular backups
6. **Review policies** - Audit Cloudflare Access rules

## Reporting Vulnerabilities

If you discover a security vulnerability:

1. **DO NOT** open a public issue
2. Email: [SECURITY_EMAIL_HERE] with details
3. Allow reasonable time for a fix
4. Coordinate disclosure timing

## Security Updates

Security updates will be:
- Announced in releases
- Tagged with `security` label
- Documented in changelog

## Compliance

PixelFlare provides tools for compliance but doesn't guarantee it. Operators are responsible for:

- GDPR compliance
- Data protection regulations
- Industry-specific requirements
- Local laws

## Known Limitations

- No built-in WAF rules (configure via Cloudflare)
- No built-in DDoS protection beyond Cloudflare
- No automated security scanning
- No penetration testing

## Security Best Practices

### Secrets Management
```bash
# Never commit secrets
echo ".env" >> .gitignore
echo ".env.local" >> .gitignore

# Use wrangler secrets for production
wrangler secret put SECRET_NAME
```

### Access Control
- Use Cloudflare Access for authentication
- Limit allowed email domains
- Review access logs regularly

### Rate Limiting
- Configure appropriate rate limits
- Monitor for abuse
- Block malicious IPs

## Resources

- [Cloudflare Security](https://www.cloudflare.com/security/)
- [OWASP Top 10](https://owasp.org/www-project-top-ten/)
- [Security Headers](https://securityheaders.com/)

---

Last updated: 2024
