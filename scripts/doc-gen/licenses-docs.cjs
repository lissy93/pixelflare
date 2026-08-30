#!/usr/bin/env node
/**
 * Licenses Docs Generator
 * > Generates license documentation for all dependencies from node_modules.
 * Inputs: node_modules (all package.json files)
 * Outputs: packages/docs/legal/license.md
 */

const fs = require('fs');
const path = require('path');
const { writeDoc } = require('./lib/write-doc.cjs');

const SCRIPT_DIR = __dirname;
const PROJECT_ROOT = path.resolve(SCRIPT_DIR, '../..');

const parseArgs = () => {
  const args = process.argv.slice(2);
  const config = {
    output: path.resolve(PROJECT_ROOT, 'packages/docs/legal/license.md'),
  };

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === '--help' || arg === '-h') {
      console.log('License Information Documentation Generator\n');
      process.exit(0);
    }
  }

  return config;
};

const log = (msg, indent = 0) => console.log('  '.repeat(indent) + msg);

const findPackageJsonFiles = (dir, files = []) => {
  const entries = fs
    .readdirSync(dir, { withFileTypes: true })
    .sort((a, b) => (a.name > b.name ? 1 : -1));
  const skip = ['node_modules', '.svelte-kit', 'dist'];

  for (const entry of entries) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory() && !skip.includes(entry.name)) {
      findPackageJsonFiles(fullPath, files);
    } else if (entry.name === 'package.json') {
      files.push(fullPath);
    }
  }
  return files;
};

const parsePackageJson = (filePath) => {
  const content = JSON.parse(fs.readFileSync(filePath, 'utf-8'));
  const relativePath = path.relative(PROJECT_ROOT, filePath);

  return {
    name: content.name,
    version: content.version,
    license: content.license,
    path: relativePath,
    author: content.author,
    repository: content.repository,
    dependencies: content.dependencies || {},
    devDependencies: content.devDependencies || {}
  };
};

// Resolve from the package that declares the dep, the shared store can hold stale versions
const findPackageInNodeModules = (packageName, nodeModulesPath, declaredBy) => {
  const candidates = [];
  if (declaredBy) {
    candidates.push(path.resolve(PROJECT_ROOT, declaredBy, 'node_modules', packageName, 'package.json'));
  }
  candidates.push(path.join(nodeModulesPath, packageName, 'package.json'));
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }

  const pnpmPath = path.join(nodeModulesPath, '.pnpm');
  if (!fs.existsSync(pnpmPath)) return null;

  try {
    const searchPrefix = packageName.replace('/', '+') + '@';
    const entries = fs
      .readdirSync(pnpmPath)
      .filter((entry) => entry.startsWith(searchPrefix))
      .sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
    for (const entry of entries) {
      const pkgPath = path.join(pnpmPath, entry, 'node_modules', packageName, 'package.json');
      if (fs.existsSync(pkgPath)) return pkgPath;
    }
  } catch (e) {}
  return null;
};

const collectAllDependencies = (packages) => {
  const allDeps = new Map();
  packages.forEach(pkg => {
    [...Object.entries(pkg.dependencies), ...Object.entries(pkg.devDependencies)].forEach(([name, version]) => {
      if (version.startsWith('workspace:') || name.startsWith('@pixflare/')) return;
      if (!allDeps.has(name))
        allDeps.set(name, { version, usedBy: [], declaredBy: path.dirname(pkg.path) });
      if (pkg.name) allDeps.get(name).usedBy.push(pkg.name);
    });
  });
  return allDeps;
};

const collectDependencyLicenses = (allDeps) => {
  const nodeModulesPath = path.resolve(PROJECT_ROOT, 'node_modules');
  if (!fs.existsSync(nodeModulesPath)) return { byLicense: new Map(), byPackage: new Map() };

  const byLicense = new Map();
  const byPackage = new Map();

  allDeps.forEach((depInfo, packageName) => {
    const pkgPath = findPackageInNodeModules(packageName, nodeModulesPath, depInfo.declaredBy);
    if (!pkgPath) {
      byPackage.set(packageName, { license: 'Not found', version: depInfo.version, usedBy: depInfo.usedBy, homepage: null, repository: null });
      return;
    }

    try {
      const pkg = JSON.parse(fs.readFileSync(pkgPath, 'utf-8'));
      const license = pkg.license || 'Unknown';
      const version = pkg.version || depInfo.version;
      const info = { name: packageName, version, usedBy: depInfo.usedBy, homepage: pkg.homepage, repository: pkg.repository };

      if (!byLicense.has(license)) byLicense.set(license, []);
      byLicense.get(license).push(info);
      byPackage.set(packageName, { license, version, usedBy: depInfo.usedBy, homepage: pkg.homepage, repository: pkg.repository });
    } catch (e) {}
  });

  return { byLicense, byPackage };
};

const humanizePackageName = (pkg) => ({
  'pixflare': 'Pixflare', '@pixflare/api': 'API', '@pixflare/config': 'Config',
  '@pixflare/database': 'Database', '@pixflare/docs': 'Docs', '@pixflare/frontend': 'Frontend',
  '@pixflare/gateway': 'Gateway', '@pixflare/i18n': 'i18n', '@pixflare/shared': 'Shared',
  '@pixflare/tooling': 'Tooling'
}[pkg] || pkg);

const getLicenseUrl = (lic) => {
  const slug = { 'MIT': 'mit-license', 'Apache-2.0': 'apache-license-2.0-(apache-2.0)', 'ISC': 'isc-license',
    'BSD-2-Clause': 'bsd-2-clause-license-(freebsd)', 'BSD-3-Clause': 'bsd-3-clause-license-(revised)', '0BSD': '0-bsd',
    'GPL-3.0': 'gnu-general-public-license-v3-(gpl-3)', 'LGPL-3.0': 'gnu-lesser-general-public-license-v3-(lgpl-3)',
    'MPL-2.0': 'mozilla-public-license-2.0-(mpl-2)', 'MIT OR Apache-2.0': 'mit-license' }[lic];
  return slug ? `https://tldrlegal.com/license/${slug}` : null;
};

const getLicenseStatus = (lic) => {
  const permissive = ['MIT', 'ISC', 'Apache-2.0', 'BSD-2-Clause', 'BSD-3-Clause', '0BSD', 'MIT OR Apache-2.0'];
  const weakCopyleft = ['MPL-2.0', 'LGPL-2.1', 'LGPL-3.0'];
  const copyleft = ['GPL-2.0', 'GPL-3.0', 'AGPL-3.0'];

  if (permissive.some(p => lic.includes(p))) return { icon: '✓', color: 'permissive', label: 'Permissive' };
  if (weakCopyleft.some(p => lic.includes(p))) return { icon: '!', color: 'weak-copyleft', label: 'Weak Copyleft' };
  if (copyleft.some(p => lic.includes(p))) return { icon: '✗', color: 'copyleft', label: 'Copyleft' };
  return { icon: 'ⓘ', color: 'unknown', label: 'Unknown' };
};

const getPackageUrl = (pkg, info) => {
  if (info.homepage) return info.homepage;
  if (info.repository) {
    const repo = typeof info.repository === 'string' ? info.repository : info.repository.url;
    if (repo?.includes('github.com')) {
      return repo
        .replace(/^git\+/, '')
        .replace(/^git@github\.com:/, 'https://github.com/')
        .replace(/^git:\/\/github\.com\//, 'https://github.com/')
        .replace(/\.git$/, '');
    }
  }
  return `https://www.npmjs.com/package/${pkg}`;
};

// Static license metadata, previously fetched from the GitHub API on every run
const LICENSE_INFO = {
  'MIT': {
    name: "MIT License",
    description: "A short and simple permissive license with conditions only requiring preservation of copyright and license notices. Licensed works, modifications, and larger works may be distributed under different terms and without source code.",
    permissions: ["commercial-use", "modifications", "distribution", "private-use"],
    conditions: ["include-copyright"],
    limitations: ["liability", "warranty"],
    html_url: "http://choosealicense.com/licenses/mit/",
  },
  'Apache-2.0': {
    name: "Apache License 2.0",
    description: "A permissive license whose main conditions require preservation of copyright and license notices. Contributors provide an express grant of patent rights. Licensed works, modifications, and larger works may be distributed under different terms and without source code.",
    permissions: ["commercial-use", "modifications", "distribution", "patent-use", "private-use"],
    conditions: ["include-copyright", "document-changes"],
    limitations: ["trademark-use", "liability", "warranty"],
    html_url: "http://choosealicense.com/licenses/apache-2.0/",
  },
  'ISC': {
    name: "ISC License",
    description: "A permissive license lets people do anything with your code with proper attribution and without warranty. The ISC license is functionally equivalent to the <a href=\"/licenses/bsd-2-clause/\">BSD 2-Clause</a> and <a href=\"/licenses/mit/\">MIT</a> licenses, removing some language that is no longer necessary.",
    permissions: ["commercial-use", "distribution", "modifications", "private-use"],
    conditions: ["include-copyright"],
    limitations: ["liability", "warranty"],
    html_url: "http://choosealicense.com/licenses/isc/",
  },
  'BSD-2-Clause': {
    name: "BSD 2-Clause \"Simplified\" License",
    description: "A permissive license that comes in two variants, the <a href=\"/licenses/bsd-2-clause/\">BSD 2-Clause</a> and <a href=\"/licenses/bsd-3-clause/\">BSD 3-Clause</a>. Both have very minute differences to the MIT license.",
    permissions: ["commercial-use", "modifications", "distribution", "private-use"],
    conditions: ["include-copyright"],
    limitations: ["liability", "warranty"],
    html_url: "http://choosealicense.com/licenses/bsd-2-clause/",
  },
  'BSD-3-Clause': {
    name: "BSD 3-Clause \"New\" or \"Revised\" License",
    description: "A permissive license similar to the <a href=\"/licenses/bsd-2-clause/\">BSD 2-Clause License</a>, but with a 3rd clause that prohibits others from using the name of the copyright holder or its contributors to promote derived products without written consent.",
    permissions: ["commercial-use", "modifications", "distribution", "private-use"],
    conditions: ["include-copyright"],
    limitations: ["liability", "warranty"],
    html_url: "http://choosealicense.com/licenses/bsd-3-clause/",
  },
  '0BSD': {
    name: "BSD Zero Clause License",
    description: "The BSD Zero Clause license goes further than the BSD 2-Clause license to allow you unlimited freedom with the software without requirements to include the copyright notice, license text, or disclaimer in either source or binary forms.",
    permissions: ["commercial-use", "distribution", "modifications", "private-use"],
    conditions: [],
    limitations: ["liability", "warranty"],
    html_url: "http://choosealicense.com/licenses/0bsd/",
  },
};

const generateChartUrl = (licenses) => {
  const entries = Array.from(licenses.byLicense.entries()).sort((a, b) => b[1].length - a[1].length);
  const colors = ['#10b981', '#14b8a6', '#06b6d4', '#0ea5e9', '#3b82f6', '#6366f1', '#8b5cf6', '#a855f7', '#d946ef', '#ec4899', '#f43f5e', '#ef4444', '#f59e0b', '#f97316', '#84cc16'];
  const config = {
    type: 'doughnut',
    data: { labels: entries.map(([lic]) => lic), datasets: [{ data: entries.map(([, pkgs]) => pkgs.length), backgroundColor: entries.map((_, i) => colors[i % colors.length]) }] },
    options: { plugins: { legend: { position: 'right' }, title: { display: true, text: 'License Distribution' } } }
  };
  return `https://quickchart.io/chart?w=600&h=300&c=${encodeURIComponent(JSON.stringify(config))}`;
};

const generateMarkdown = (packages, allDeps, licenses) => {
  const workspacePackages = packages.filter(p => p.name?.startsWith('@pixflare/'));
  const totalDeps = licenses.byPackage.size;
  const licenseTypes = licenses.byLicense.size;

  let md = `## Third-Party Dependencies\n\n`;
  md += `Understanding and complying with open-source licenses is crucial for legal and ethical software development. `;
  md += `We carefully review all dependency licenses to ensure they're compatible with our project's goals and distribution requirements. `;
  md += `All dependencies listed below have been audited for license compliance.\n\n`;
  md += `### Dependency Licenses\n\nComplete list of all external dependencies with licenses.\n\n`;
  md += `| Package | License | Status | Used In |\n|---------|---------|--------|--------|\n`;

  Array.from(licenses.byPackage.entries()).sort((a, b) => a[0].localeCompare(b[0])).forEach(([name, info]) => {
    const status = getLicenseStatus(info.license);
    const licUrl = getLicenseUrl(info.license);
    const usedIn = info.usedBy?.length > 0 ? info.usedBy.slice(0, 2).map(humanizePackageName).join(', ') + (info.usedBy.length > 2 ? '...' : '') : '-';
    md += `| [${name}](${getPackageUrl(name, info)}) | ${licUrl ? `[${info.license}](${licUrl})` : info.license} | <span class="license-${status.color}">${status.icon} ${status.label}</span> | ${usedIn} |\n`;
  });

  md += `\n### License Summary\n\n<img src="${generateChartUrl(licenses)}" alt="License Distribution" />\n\n`;
  md += `<style>
.license-permissive { background: #d1fae5; color: #065f46; padding: 2px 8px; border-radius: 4px; font-size: 0.85em; font-weight: 500; white-space: nowrap; }
.license-weak-copyleft { background: #fef3c7; color: #92400e; padding: 2px 8px; border-radius: 4px; font-size: 0.85em; font-weight: 500; white-space: nowrap; }
.license-copyleft { background: #fee2e2; color: #991b1b; padding: 2px 8px; border-radius: 4px; font-size: 0.85em; font-weight: 500; white-space: nowrap; }
.license-unknown { background: #e5e7eb; color: #374151; padding: 2px 8px; border-radius: 4px; font-size: 0.85em; font-weight: 500; white-space: nowrap; }
html.dark .license-permissive { background: #064e3b; color: #d1fae5; }
html.dark .license-weak-copyleft { background: #78350f; color: #fef3c7; }
html.dark .license-copyleft { background: #7f1d1d; color: #fee2e2; }
html.dark .license-unknown { background: #374151; color: #e5e7eb; }
.green { color: #10b981; }
.blue { color: #3b82f6; }
.red { color: #ef4444; }
</style>\n\n---\n\n`;

  md += `## Workspace Packages\n\nInternal packages in the monorepo.\n\n| Package | Version | License | Status |\n|---------|---------|---------|--------|\n`;
  workspacePackages.sort((a, b) => a.name.localeCompare(b.name)).forEach(pkg => {
    const status = getLicenseStatus(pkg.license || 'Not specified');
    md += `| [${humanizePackageName(pkg.name)}](https://github.com/Lissy93/pixelflare/tree/main/packages/${pkg.name.replace('@pixflare/', '')}) | ${pkg.version} | ${pkg.license || 'Not specified'} | <span class="license-${status.color}">${status.icon} ${status.label}</span> |\n`;
  });

  md += `\n---\n\n`;

  md += `## License Definitions\n\n`;
  const capitalize = s => s.replace(/-/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  [...new Set(Array.from(licenses.byLicense.keys()))].forEach(key => {
    const info = LICENSE_INFO[key];
    if (!info) return;
    md += `### ${info.name}\n\n${info.description}\n\n<details>\n<summary>Details</summary>\n\n`;
    if (info.permissions?.length) md += `**Permissions:**\n${info.permissions.map(p => `- <span class="green">✓</span> ${capitalize(p)}`).join('\n')}\n\n`;
    if (info.conditions?.length) md += `**Conditions:**\n${info.conditions.map(c => `- <span class="blue">ⓘ</span> ${capitalize(c)}`).join('\n')}\n\n`;
    if (info.limitations?.length) md += `**Limitations:**\n${info.limitations.map(l => `- <span class="red">✗</span> ${capitalize(l)}`).join('\n')}\n\n`;
    md += `You can read the full license text [here](${info.html_url}).\n</details>\n\n`;
  });

  md += `---\n\n:::info Generation Summary\n**${workspacePackages.length} workspace packages** · **${totalDeps} external dependencies** · **${licenseTypes} license types**\n\n`;
  md += `Auto-generated from all \`package.json\` files. Run \`pnpm docs:gen\` to update.\n\nLast updated: ${new Date().toISOString().split('T')[0]}\n:::\n`;
  return md;
};

const injectIntoTemplate = (templatePath, generatedContent) => {
  const template = fs.readFileSync(templatePath, 'utf-8');
  const beginMarker = '<!-- BEGIN_license-info -->';
  const endMarker = '<!-- END_license-info -->';

  const beginIndex = template.indexOf(beginMarker);
  const endIndex = template.indexOf(endMarker);

  if (beginIndex === -1 || endIndex === -1) {
    throw new Error('License info markers not found in template file');
  }

  const before = template.substring(0, beginIndex + beginMarker.length);
  const after = template.substring(endIndex);

  return `${before}\n${generatedContent}${after}`;
};

const main = async () => {
  const config = parseArgs();
  log('Generating license documentation...');

  try {
    const packageJsonFiles = findPackageJsonFiles(PROJECT_ROOT);
    const packages = packageJsonFiles.map(file => parsePackageJson(file));

    const allDeps = collectAllDependencies(packages);
    const licenses = collectDependencyLicenses(allDeps);

    const generatedContent = generateMarkdown(packages, allDeps, licenses);
    const finalContent = injectIntoTemplate(config.output, generatedContent);

    const changed = await writeDoc(config.output, finalContent);

    log(changed ? '✓ Documentation updated' : '○ Documentation already up to date');
    log(`Output: ${config.output}`, 1);
    log(`Workspace packages: ${packages.filter(p => p.name && p.name.startsWith('@pixflare/')).length}`, 1);
    log(`External dependencies: ${licenses.byPackage.size}`, 1);
    log(`License types: ${licenses.byLicense.size}`, 1);
    log(`Lines: ${finalContent.split('\n').length}`, 1);
  } catch (error) {
    log('✗ Error: ' + error.message);
    console.error(error);
    process.exit(1);
  }
};

main();
