import { useState } from 'react';
import { DateTimePicker } from '@plocks/dates';

export function Demo() {
  const [value, setValue] = useState<Date | null>(null);

  return (
    <DateTimePicker
      label="Starts at"
      placeholder="Pick date and time"
      value={value}
      onChange={setValue}
      clearable
      fullWidth
    />
  );
}
