import { readdirSync, statSync, readFileSync } from 'fs';
import { join } from 'path';
import matter from 'gray-matter';
import type { DefaultTheme } from 'vitepress';

interface SidebarItem {
  text: string;
  link?: string;
  items?: SidebarItem[];
  collapsed?: boolean;
}

interface FileMetadata {
  title: string;
  order?: number;
  collapsed?: boolean;
  hidden?: boolean;
}

/**
 * Automatically generate VitePress sidebar from directory structure
 * Uses frontmatter metadata for titles and ordering
 */
export function generateSidebar(docsPath: string): DefaultTheme.Sidebar {
  const sidebar: DefaultTheme.Sidebar = {};

  // Get top-level directories
  const topLevelDirs = readdirSync(docsPath).filter((entry) => {
    const fullPath = join(docsPath, entry);
    return (
      statSync(fullPath).isDirectory() &&
      !entry.startsWith('.') &&
      !entry.startsWith('_') &&
      entry !== 'node_modules' &&
      entry !== 'public'
    );
  });

  for (const dir of topLevelDirs) {
    const dirPath = join(docsPath, dir);
    sidebar[`/${dir}/`] = buildSidebarSection(dirPath, `/${dir}`);
  }

  return sidebar;
}

function buildSidebarSection(dirPath: string, baseUrl: string): DefaultTheme.SidebarItem[] {
  const items: SidebarItem[] = [];
  const entries = readdirSync(dirPath);

  // Separate files and directories
  const files: Array<{ name: string; metadata: FileMetadata }> = [];
  const dirs: Array<{ name: string; path: string }> = [];

  for (const entry of entries) {
    const fullPath = join(dirPath, entry);
    const stat = statSync(fullPath);

    if (stat.isDirectory() && !entry.startsWith('.') && !entry.startsWith('_')) {
      dirs.push({ name: entry, path: fullPath });
    } else if (entry.endsWith('.md')) {
      const content = readFileSync(fullPath, 'utf-8');
      const { data } = matter(content);

      // Skip hidden pages
      if (data.hidden === true) {
        continue;
      }

      // Skip index files at root level
      if (entry === 'index.md') {
        files.push({
          name: entry,
          metadata: {
            title: data.title || 'Overview',
            order: data.order ?? 0,
          },
        });
      } else {
        files.push({
          name: entry,
          metadata: {
            title: data.title || formatTitle(entry),
            order: data.order ?? 100,
          },
        });
      }
    }
  }

  // Sort files by order, then alphabetically
  files.sort((a, b) => {
    if (a.metadata.order !== b.metadata.order) {
      return a.metadata.order! - b.metadata.order!;
    }
    return a.metadata.title.localeCompare(b.metadata.title);
  });

  // Add files
  for (const file of files) {
    const fileName = file.name.replace(/\.md$/, '');
    const link = file.name === 'index.md' ? baseUrl + '/' : `${baseUrl}/${fileName}`;

    items.push({
      text: file.metadata.title,
      link,
    });
  }

  // Add directories (recursively)
  for (const dir of dirs) {
    const subItems = buildSidebarSection(dir.path, `${baseUrl}/${dir.name}`);

    if (subItems.length > 0) {
      // Try to get metadata from directory's index.md
      const indexPath = join(dir.path, 'index.md');
      let dirTitle = formatTitle(dir.name);
      let collapsed = false;

      try {
        const content = readFileSync(indexPath, 'utf-8');
        const { data } = matter(content);
        dirTitle = data.title || dirTitle;
        collapsed = data.collapsed ?? false;
      } catch {
        // No index.md, use formatted directory name
      }

      items.push({
        text: dirTitle,
        items: subItems,
        collapsed,
      });
    }
  }

  return items;
}

/**
 * Format filename to readable title
 * Example: "quick-start.md" -> "Quick Start"
 */
function formatTitle(filename: string): string {
  return filename
    .replace(/\.md$/, '')
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (char) => char.toUpperCase());
}
