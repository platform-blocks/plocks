import { Checkbox } from '@plocks/ui';

export function Demo() {
  return (
    <Checkbox
      defaultChecked
      label="Send launch updates"
      description="One message per milestone"
      styles={{
        indicator: { borderRadius: 999 },
        label: { letterSpacing: 0.5, textTransform: 'uppercase' },
        description: { fontStyle: 'italic' },
      }}
    />
  );
}
