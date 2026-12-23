import { MaskedDateInput } from '@plocks/dates';

export function Demo() {
  return (
    <MaskedDateInput
      label="Launch date"
      styles={{
        label: { textTransform: 'uppercase', letterSpacing: 1 },
        frame: { borderWidth: 2, borderRadius: 0 },
        input: { fontWeight: '600' },
        separator: { opacity: 0.4 },
      }}
    />
  );
}
