/** Written by scripts/build-registry.ts. Pro items carry no source. */
export interface CatalogItem {
  name: string;
  title: string;
  kind: 'component' | 'layout';
  pro: boolean;
  text: string;
  install: string;
  markdown: string;
  source?: { path: string; content: string }[];
  examples: { file: string; title: string; code: string }[];
}
export interface Catalog {
  site: string;
  items: CatalogItem[];
  docs: { slug: string; title: string; text: string; markdown: string }[];
  themes: { name: string; title: string; install: string; css: string }[];
}
