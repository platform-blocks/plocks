import { Switch } from '@plocks/ui';

export function Demo() {
  return (
    <Switch
      defaultChecked
      label="Autopilot"
      styles={{
        track: { borderRadius: 6 },
        thumb: { borderRadius: 4 },
        label: { letterSpacing: 0.5, textTransform: 'uppercase' },
      }}
    />
  );
}
