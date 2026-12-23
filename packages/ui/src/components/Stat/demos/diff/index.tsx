import { Flex, Stat } from '@plocks/ui';

export function Demo() {
  return (
    <Flex gap="xl" wrap="wrap">
      <Stat label="Signups" value={1284} thousandSeparator diff={12.5} diffLabel="vs last week" />
      <Stat label="Sessions" value={9420} thousandSeparator diff={-3} diffLabel="vs last week" />
      <Stat label="Error rate" value={0.42} suffix="%" diff={-18} invertDiff diffLabel="vs last week" />
    </Flex>
  );
}
