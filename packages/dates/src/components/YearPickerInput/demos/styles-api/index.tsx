import { YearPickerInput } from '@plocks/dates';

export function Demo() {
  return (
    <YearPickerInput
      label="Launch year"
      styles={{
        label: { textTransform: 'uppercase', letterSpacing: 1 },
        frame: { borderWidth: 2, borderRadius: 0 },
        input: { fontWeight: '600' },
      }}
    />
  );
}
