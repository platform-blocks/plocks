import { Icon, Stat } from '@plocks/ui';

export function Demo() {
  return (
    <Stat align="center" size="lg">
      <Icon name="star" size={24} color="warning" />
      <Stat.Value value={4.8} decimalScale={1} fixedDecimalScale />
      <Stat.Label>Average rating</Stat.Label>
      <Stat.Diff value={0.3} format={(diff) => Math.abs(diff).toFixed(1)} label="this month" />
    </Stat>
  );
}
