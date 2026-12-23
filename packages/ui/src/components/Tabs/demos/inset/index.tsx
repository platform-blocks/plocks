import { Tabs, Text } from '@plocks/ui';

const ITEMS = [
  { key: 'day', label: 'Day', content: <Text>Today's activity.</Text> },
  { key: 'week', label: 'Week', content: <Text>The last seven days.</Text> },
  { key: 'month', label: 'Month', content: <Text>The last thirty days.</Text> },
];

export function Demo() {
  return <Tabs variant="inset" items={ITEMS} />;
}
