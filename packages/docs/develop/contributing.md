---
title: Contributing
description: How to contribute to Pixelflare, from reporting bugs and translating to opening your first pull request
head:
  - - meta
    - name: keywords
      content: contributing, open source, pull request, pixelflare development, code style, commit conventions
---

# Contributing

Thanks for wanting to help out! 💖 Pixelflare is open source, and contributions of all sizes are welcome, whether that's fixing a typo or building a whole feature.

## Ways to Help

- **Report a bug.** [Open an issue](https://github.com/lissy93/pixelflare/issues/new) with what happened and how to make it happen again. See [Reporting a Bug](/deploy/resolving-issues/self-hosted-support#reporting-a-bug) for what's useful to include
- **Suggest a feature.** Open an issue describing what you'd like, and why
- **Translate.** Pixelflare's web app can be translated into any language, see [Translations](/develop/translations)
- **Improve these docs.** Every page has an _Edit this page on GitHub_ link at the bottom
- **Write code.** Pick an open issue, or something that's bugged you, and send a pull request
- **Review pull requests**, or share Pixelflare with someone who'd find it useful

Security issues are the exception. Please report those privately, as described in the [Security Policy](/legal/security).

## Your First Pull Request

1. **Talk first, for anything big.** For a new feature or a large refactor, open an issue before you start, so we can agree on the approach and nobody's work goes to waste
2. **Fork and clone** the repo, then follow [Local Setup](/develop/local-setup) to get it running
3. **Make a branch**, named like `feat/album-covers` or `fix/upload-timeout`
4. **Make your change**, following the [Development Workflow](/develop/workflow) and the code style below
5. **Run the checks** with `pnpm hold-my-beer`, which regenerates the docs, then lints, type checks, formats and tests everything
6. **Open a pull request** into `main`, and fill in the template

CI then runs on your pull request, see [CI/CD Pipeline](/develop/ci-cd). Once it passes and has been reviewed, it gets merged and deployed.

## Code Style

Prettier and ESLint handle most of the formatting, so you rarely need to think about it. Beyond that:

- **TypeScript is strict everywhere**, with no `any` or `@ts-ignore`
- **Constants go in `@pixflare/config`**, and shared types and helpers in `@pixflare/shared`, rather than inline
- **No hardcoded text in the web app.** Every user-facing string goes in `packages/i18n/messages/en.json`
- **Keep the API layered.** Routes stay thin, business logic and database access go in services, and every endpoint has a [Zod schema](/develop/validation)
- **Never edit a committed migration.** Add a new one instead
- **New API behaviour needs a test.** See [Testing](/develop/testing)
- **Reuse before you write.** If something similar already exists, extend it rather than making a near copy
- **Keep comments short**, explaining why rather than what

When in doubt, match whatever the neighbouring code does.

## Commit Messages

Keep them short, lowercase and to the point, with a [conventional commit](https://www.conventionalcommits.org/) prefix:

```
feat: add album cover images
fix: stop uploads timing out on slow connections
docs: explain s3 backup setup
```

The prefixes in use are `feat`, `fix`, `docs`, `refactor`, `test`, `chore`, `ci`, `deps` and `infra`.

## AI-Generated Code

You're welcome to use AI tools, but please say so in your pull request, as the template asks. You're responsible for understanding, testing and standing behind everything you submit, however it was written.

## Be Kind

Please be friendly, patient and respectful to everyone here. We're all just trying to make something useful.

## License

Pixelflare is [MIT licensed](/legal/license), and anything you contribute is shared under the same license.
