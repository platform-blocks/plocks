import { DateTimePicker } from '@plocks/dates';

export function Demo() {
  return (
    <DateTimePicker
      label="Liftoff"
      styles={{
        label: { textTransform: 'uppercase', letterSpacing: 1 },
        frame: { borderWidth: 2, borderRadius: 0 },
        input: { fontWeight: '600' },
      }}
    />
  );
}
