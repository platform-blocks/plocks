import { MaskedDateInput } from '@plocks/dates';

const inDays = (days: number) => () => {
  const date = new Date();
  date.setDate(date.getDate() + days);
  return date;
};

export function Demo() {
  return (
    <MaskedDateInput
      label="Due date"
      presets={[
        { label: 'Today', value: inDays(0) },
        { label: 'Tomorrow', value: inDays(1) },
        { label: 'Next week', value: inDays(7) },
      ]}
      closeDropdownOnPresetSelect
    />
  );
}
