import { ControlField } from '@plocks/ui';

export function Demo() {
  return (
    <ControlField
      defaultChecked
      label="Launch alerts"
      description="One message per milestone"
      styles={{
        control: { paddingVertical: 12 },
        label: { textTransform: 'uppercase', letterSpacing: 1 },
        description: { fontStyle: 'italic' },
        indicator: { marginStart: 24 },
      }}
    />
  );
}
