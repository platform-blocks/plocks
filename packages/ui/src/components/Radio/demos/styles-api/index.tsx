import { Radio } from '@plocks/ui';

export function Demo() {
  return (
    <Radio
      value="orbit"
      checked
      label="Low Earth orbit"
      description="Two hours to docking"
      styles={{
        indicator: { transform: [{ scale: 1.2 }] },
        label: { letterSpacing: 0.5, textTransform: 'uppercase' },
        description: { fontStyle: 'italic' },
      }}
    />
  );
}
