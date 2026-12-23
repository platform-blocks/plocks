import { NumberInput } from '@plocks/ui';

export function Demo() {
  return (
    <NumberInput
      label="Guests"
      defaultValue={2}
      min={1}
      max={12}
      withControls
      controlsPosition="sides"
      maw={220}
    />
  );
}
