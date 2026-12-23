import { DatePickerInput } from '@plocks/dates';

export function Demo() {
  return (
    <DatePickerInput
      type="multiple"
      label="Days off"
      valueDisplay="pills"
      maxDisplayedValues={2}
      displayFormat="MMM d"
      defaultValue={[new Date(2026, 2, 3), new Date(2026, 2, 10), new Date(2026, 2, 17)]}
      fullWidth
    />
  );
}
