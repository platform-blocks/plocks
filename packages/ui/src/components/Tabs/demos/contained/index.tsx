import { Tabs, Text } from '@plocks/ui';

const ITEMS = [
  { key: 'preview', label: 'Preview', content: <Text>The rendered result.</Text> },
  { key: 'code', label: 'Code', content: <Text>The source behind it.</Text> },
  { key: 'props', label: 'Props', content: <Text>Everything it accepts.</Text> },
];

export function Demo() {
  return <Tabs variant="contained" items={ITEMS} />;
}
