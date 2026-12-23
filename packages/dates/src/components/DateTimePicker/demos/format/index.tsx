import { DateTimePicker } from '@plocks/dates';

export function Demo() {
  return (
    <DateTimePicker
      label="Delivery window"
      defaultValue={new Date(2026, 2, 10, 14, 30)}
      valueFormat="dd/MM/yyyy hh:mm:ss A"
      timeFormat={12}
      withSeconds
      minDate={new Date(2026, 2, 5, 9, 0)}
      maxDate={new Date(2026, 2, 25, 18, 0)}
      fullWidth
    />
  );
}
