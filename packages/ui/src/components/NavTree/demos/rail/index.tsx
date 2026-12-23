import { useState } from 'react';
import { NavTree, type NavTreeItem } from '@plocks/ui';

const ROUTES: NavTreeItem[] = [
  { label: 'Getting Started', href: '/getting-started' },
  { label: 'Button', href: '/components/Button', group: ['Components', 'Input'] },
  { label: 'Select', href: '/components/Select', group: ['Components', 'Input'] },
  { label: 'Card', href: '/components/Card', group: ['Components', 'Display'] },
  { label: 'Badge', href: '/components/Badge', group: ['Components', 'Display'] },
];

export function Demo() {
  const [route, setRoute] = useState('/components/Select');

  return (
    <NavTree
      variant="rail"
      items={ROUTES}
      activeHref={route}
      onNavigate={(item) => setRoute(item.href)}
      showGuides
      size="md"
    />
  );
}
