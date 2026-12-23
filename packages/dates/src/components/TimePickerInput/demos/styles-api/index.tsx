import { TimePickerInput } from '@plocks/dates';

export function Demo() {
  return (
    <TimePickerInput
      label="Liftoff"
      styles={{
        label: { textTransform: 'uppercase', letterSpacing: 1 },
        frame: { borderWidth: 2, borderRadius: 0 },
        input: { fontWeight: '600' },
      }}
    />
  );
}
