import type { DocManifest, DocPage } from '@pixflare/shared';

export interface GroupedSection {
  name: string;
  subsections: {
    name: string;
    pages: DocPage[];
  }[];
}

export function groupDocsBySection(
  manifest: DocManifest,
  sectionNames: string[]
): GroupedSection[] {
  return sectionNames
    .map((sectionName) => {
      const sectionPages = manifest.pages.filter(
        (page) => page.section === sectionName && page.title !== 'Untitled'
      );

      const subsectionMap = new Map<string, DocPage[]>();

      sectionPages.forEach((page) => {
        const subsectionName = page.subsection || 'General';
        if (!subsectionMap.has(subsectionName)) {
          subsectionMap.set(subsectionName, []);
        }
        subsectionMap.get(subsectionName)!.push(page);
      });

      const subsections = Array.from(subsectionMap.entries())
        .map(([name, pages]) => ({
          name,
          pages: pages.sort((a, b) => (a.priority || 50) - (b.priority || 50)),
        }))
        .sort((a, b) => {
          const aMinPriority = Math.min(...a.pages.map((p) => p.priority || 50));
          const bMinPriority = Math.min(...b.pages.map((p) => p.priority || 50));
          return aMinPriority - bMinPriority;
        });

      return {
        name: sectionName,
        subsections,
      };
    })
    .filter((section) => section.subsections.length > 0);
}

export function getOverviewPages(manifest: DocManifest): DocPage[] {
  return manifest.pages
    .filter((page) => page.section === 'Overview' && page.title !== 'Untitled')
    .sort((a, b) => (a.priority || 50) - (b.priority || 50));
}

export function getLegalPages(manifest: DocManifest): DocPage[] {
  return manifest.pages
    .filter((page) => page.section === 'Legal' && page.title !== 'Untitled')
    .sort((a, b) => a.title.localeCompare(b.title));
}

export function isActiveRoute(pageUrl: string, currentPath: string): boolean {
  const normalizedPageUrl = `/docs${pageUrl}`;
  return currentPath === normalizedPageUrl || currentPath.startsWith(`${normalizedPageUrl}/`);
}
