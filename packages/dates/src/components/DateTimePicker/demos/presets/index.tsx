import { DateTimePicker } from '@plocks/dates';

const tomorrowAt = (hours: number) => () => {
  const date = new Date();
  date.setDate(date.getDate() + 1);
  date.setHours(hours, 0, 0, 0);
  return date;
};

export function Demo() {
  return (
    <DateTimePicker
      label="Remind me"
      presets={[
        { label: 'Now', value: () => new Date() },
        { label: 'Tomorrow 9:00', value: tomorrowAt(9) },
        { label: 'Tomorrow 17:00', value: tomorrowAt(17) },
      ]}
      closeDropdownOnPresetSelect
      fullWidth
    />
  );
}
