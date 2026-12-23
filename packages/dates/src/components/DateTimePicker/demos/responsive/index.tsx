import { DateTimePicker } from '@plocks/dates';

export function Demo() {
  return (
    <DateTimePicker
      label="Departure"
      dropdownType={{ base: 'sheet', md: 'popover' }}
      submitButtonLabel="Set departure"
      fullWidth
    />
  );
}
