export const SITE = {
  title: 'Pixelflare',
  icon: '/favicon.png',
  description:
    'Welcome to Pixelflare. The edge-powered image CDN - fast, free, and fully under your control 🌈',
  descriptionLong:
    "A high-performance, self-hosted image CDN built on Cloudflare's " +
    'edge infrastructure. Optimized for speed, security, and seamless content ' +
    'delivery with automatic image transformations, intelligent caching, ' +
    'and powerful organization features.',
};

export const REPO = {
  host: 'https://github.com',
  user: 'lissy93',
  name: 'pixelflare',
};

export const LINKS = {
  homepage: 'https://pixelflare.cc',
  web_ui: '',
  docs: 'https://pixelflare.cc/docs',
  api_spec: `/api/v1/docs`,
  github: `${REPO.host}/${REPO.user}/${REPO.name}`,
};

export const LEGAL = {
  license: `${REPO.host}/${REPO.user}/${REPO.name}/blob/main/LICENSE`,
  security: '/security.txt',
  privacy: '/docs/legal/privacy',
  terms: '/docs/legal/terms',
};

export const AUTHOR = {
  name: 'Alicia Sykes',
  github: 'https://github.com/lissy93',
  sponsor: 'https://github.com/sponsors/lissy93',
  website: 'https://aliciasykes.com',
};

export const LICENSE = {
  name: 'MIT',
  url: LEGAL.license,
  author: AUTHOR.name,
  authorUrl: AUTHOR.website,
  date: new Date().getFullYear(),
};

export const SUPPORT = {
  email: 'support@as93.net',
};

export const PROFILE = {
  name: AUTHOR.name,
  username: '@Lissy93',
  avatar: `${AUTHOR.github}.png`,
  bio: 'I build and run free & open source, privacy-respecting apps for developers and (sometimes) humans',
  githubUrl: AUTHOR.github,
  sponsorUrl: AUTHOR.sponsor,
};

export const OTHER_APPS = {
  url: 'https://lissy93.github.io',
};

export const GITHUB_ISSUES = {
  url: `${REPO.host}/${REPO.user}/${REPO.name}/issues/new/choose`,
};
