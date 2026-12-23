import { PinInput } from '@plocks/ui';

export function Demo() {
  return (
    <PinInput
      label="Launch code"
      length={4}
      styles={{
        label: { textTransform: 'uppercase', letterSpacing: 1 },
        cells: { justifyContent: 'flex-start' },
        cell: { borderWidth: 2, borderRadius: 0 },
        input: { fontWeight: '700' },
      }}
    />
  );
}
