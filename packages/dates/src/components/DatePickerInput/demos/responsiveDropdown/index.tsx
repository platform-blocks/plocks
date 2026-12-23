import { DatePickerInput } from '@plocks/dates';

export function Demo() {
  return (
    <DatePickerInput
      type="range"
      label="Stay"
      dropdownType={{ base: 'sheet', md: 'popover' }}
      applyOnSubmit
      fullWidth
    />
  );
}
