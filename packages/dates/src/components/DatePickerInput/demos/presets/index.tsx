import { DatePickerInput } from '@plocks/dates';

const inDays = (days: number) => () => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
};

export function Demo() {
  return (
    <DatePickerInput
      label="Due date"
      presets={[
        { label: 'Today', value: inDays(0) },
        { label: 'Tomorrow', value: inDays(1) },
        { label: 'In a week', value: inDays(7) },
      ]}
      closeDropdownOnPresetSelect
      fullWidth
    />
  );
}
