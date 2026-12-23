import { QuarterPickerInput } from '@plocks/dates';

export function Demo() {
  return (
    <QuarterPickerInput
      label="Fiscal quarter"
      styles={{
        label: { textTransform: 'uppercase', letterSpacing: 1 },
        frame: { borderWidth: 2, borderRadius: 0 },
        input: { fontWeight: '600' },
      }}
    />
  );
}
