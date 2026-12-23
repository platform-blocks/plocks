import { NumberInput } from '@plocks/ui';

export function Demo() {
  return (
    <NumberInput
      label="Crew size"
      defaultValue={4}
      min={1}
      max={12}
      withControls
      controlsPosition="sides"
      styles={{
        frame: { borderWidth: 2, borderRadius: 999 },
        input: { textAlign: 'center', fontWeight: '600' },
        control: { paddingHorizontal: 12 },
      }}
    />
  );
}
