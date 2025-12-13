export interface DocPage {
  title: string;
  description: string;
  url: string;
  section: string;
  subsection?: string;
  priority?: number;
  featured?: boolean;
  learn?: boolean;
}

export interface DocManifest {
  pages: DocPage[];
  generatedAt: string;
}
