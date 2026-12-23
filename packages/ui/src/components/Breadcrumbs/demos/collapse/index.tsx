import { Block, Breadcrumbs } from '@plocks/ui';

const ITEMS = [
  { label: 'Home', href: '/' },
  { label: 'Products', href: '/products' },
  { label: 'Electronics', href: '/products/electronics' },
  { label: 'Phones', href: '/products/electronics/phones' },
  { label: 'Accessories', href: '/products/electronics/phones/accessories' },
  { label: 'Wireless chargers' },
];

export function Demo() {
  return (
    <Block maw={360} fullWidth>
      <Breadcrumbs items={ITEMS} collapse={{ minVisible: 2 }} />
    </Block>
  );
}
