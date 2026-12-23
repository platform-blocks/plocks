// Expo exports these routes as directories with index.html on GitHub Pages.
const SECTION_PATHS = [
  '/getting-started', '/examples', '/extensions', '/components', '/charts', '/hooks',
  '/accessibility', '/theming', '/localization', '/contribute', '/llms', '/faq', '/changelog',
] as const;

const directories = new Set<string>([...SECTION_PATHS, '/visual-checks']);

export function publicPath(href: string): string {
  const path = href.split(/[?#]/, 1)[0];
  return directories.has(path) ? path + '/' + href.slice(path.length) : href;
}
