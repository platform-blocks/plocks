import { TableOfContents } from '@plocks/ui';

const ITEMS = [
  { id: 'overview', value: 'Overview', depth: 1 },
  { id: 'install', value: 'Installation', depth: 2 },
  { id: 'usage', value: 'Usage', depth: 2 },
  { id: 'theming', value: 'Theming', depth: 1 },
  { id: 'accessibility', value: 'Accessibility', depth: 1 },
];

export function Demo() {
  return <TableOfContents initialData={ITEMS} variant="rail" maw={240} />;
}
