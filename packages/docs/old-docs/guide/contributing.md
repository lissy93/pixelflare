---
title: "Contributing to PixelFlare"
---

# Contributing to PixelFlare

Thank you for considering contributing to PixelFlare! This document provides guidelines for contributing.

## Code of Conduct

Be respectful, inclusive, and constructive. We're all here to build something great together.

## How to Contribute

### Reporting Bugs

1. Check if the bug is already reported in Issues
2. Use the bug report template
3. Include:
   - Steps to reproduce
   - Expected vs actual behavior
   - Environment (OS, Node version, etc.)
   - Relevant logs or screenshots

### Suggesting Features

1. Check if the feature is already requested
2. Use the feature request template
3. Clearly describe the use case and benefits

### Pull Requests

1. Fork the repository
2. Create a feature branch (`feature/amazing-feature`)
3. Make your changes
4. Write/update tests
5. Ensure all tests pass (`pnpm test`)
6. Update documentation
7. Submit a pull request

## Development Setup

```bash
# Clone your fork
git clone https://github.com/yourusername/pixflare.git
cd pixflare

# Install dependencies
pnpm install

# Run locally
pnpm dev

# Run tests
pnpm test

# Type check
pnpm type-check
```

## Project Structure

```
pixflare/
├─ packages/
│  ├─ api/          # Workers API (Hono)
│  ├─ consumer/     # Queue consumer
│  ├─ frontend/     # SvelteKit UI
│  ├─ shared/       # Shared types/utils
│  └─ migrations/   # D1 migrations
├─ wrangler.toml    # Worker config
└─ .github/         # CI/CD workflows
```

## Coding Standards

### TypeScript

- Use TypeScript for all new code
- Enable strict mode
- Prefer explicit types over `any`
- Document public APIs with JSDoc

### Code Style

- Use Prettier (auto-formatted on commit)
- Follow existing patterns
- Keep functions small and focused
- Write self-documenting code

### Naming Conventions

- **Files**: kebab-case (`image-card.svelte`)
- **Components**: PascalCase (`ImageCard.svelte`)
- **Functions**: camelCase (`getImage`)
- **Constants**: UPPER_SNAKE_CASE (`MAX_UPLOAD_BYTES`)
- **Types**: PascalCase (`ImageResource`)

### Comments

- Explain *why*, not *what*
- Document complex logic
- Keep comments up to date
- Use TODO comments sparingly

## Testing

- Write tests for new features
- Maintain existing tests
- Aim for meaningful coverage
- Test edge cases

```bash
# Run all tests
pnpm test

# Run specific package tests
pnpm --filter @pixflare/api test
```

## Commit Messages

Use conventional commits:

```
feat: add image tagging support
fix: resolve upload timeout issue
docs: update API documentation
chore: upgrade dependencies
test: add variant generation tests
```

## Documentation

- Update README for user-facing changes
- Update API.md for API changes
- Update inline code documentation
- Include examples where helpful

## Review Process

1. All PRs require review
2. CI must pass (tests, type checks, builds)
3. Code should follow project conventions
4. Documentation must be updated
5. Breaking changes need migration guide

## Release Process

Maintainers will:
1. Review and merge PRs
2. Update CHANGELOG.md
3. Create release tags
4. Deploy to production
5. Announce releases

## Getting Help

- **Questions**: GitHub Discussions
- **Bugs**: GitHub Issues
- **Security**: Email maintainers privately

## License

By contributing, you agree your contributions will be licensed under the MIT License.

## Recognition

Contributors will be recognized in:
- README.md
- Release notes
- Project website

Thank you for making PixelFlare better!
