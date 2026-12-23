import { Block, Slider, Text, useThrottledState } from '@plocks/ui';

export function Demo() {
  const [value, setValue] = useThrottledState(20, 500);

  return (
    <Block maw={320} fullWidth>
      <Slider defaultValue={20} onChange={setValue} />
      <Text size="sm" ff="monospace">Throttled: {value}</Text>
    </Block>
  );
}
