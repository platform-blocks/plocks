import { Progress } from '@plocks/ui';

export function Demo() {
  return (
    <Progress
      value={64}
      label="Fuel"
      w={320}
      styles={{
        label: { textTransform: 'uppercase', letterSpacing: 1 },
        track: { borderRadius: 0, height: 12 },
        bar: { borderRadius: 0 },
      }}
    />
  );
}
