import { useState } from 'react';
import { DateTimePicker } from '@plocks/dates';

export function Demo() {
  const [value, setValue] = useState<Date | null>(new Date(2026, 2, 10, 14, 30));

  return <DateTimePicker.Inline value={value} onChange={setValue} minuteStep={5} />;
}
