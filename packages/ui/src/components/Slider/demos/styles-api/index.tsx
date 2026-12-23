import { Slider } from '@plocks/ui';

export function Demo() {
  return (
    <Slider
      label="Thrust"
      defaultValue={60}
      w={320}
      styles={{
        label: { textTransform: 'uppercase', letterSpacing: 1 },
        track: { borderRadius: 0 },
        activeTrack: { borderRadius: 0 },
        thumb: { borderRadius: 4 },
      }}
    />
  );
}
