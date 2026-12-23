import { FileInput } from '@plocks/ui';

export function Demo() {
  return (
    <FileInput
      label="Flight plan"
      placeholder="Attach a file"
      styles={{
        label: { textTransform: 'uppercase', letterSpacing: 1 },
        control: { borderWidth: 2, borderRadius: 0, borderStyle: 'dashed' },
        controlLabel: { fontWeight: '700' },
        file: { borderRadius: 0 },
      }}
    />
  );
}
