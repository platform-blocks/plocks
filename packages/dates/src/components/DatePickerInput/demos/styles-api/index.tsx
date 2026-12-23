import { DatePickerInput } from '@plocks/dates';

export function Demo() {
  return (
    <DatePickerInput
      label="Launch date"
      placeholder="Pick a date"
      styles={{
        label: { textTransform: 'uppercase', letterSpacing: 1 },
        frame: { borderWidth: 2, borderRadius: 0 },
        input: { fontWeight: '600' },
      }}
    />
  );
}
