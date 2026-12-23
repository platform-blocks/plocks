import { useState } from 'react';
import { YearView } from '@plocks/schedule';

export function Demo() {
  const [date, setDate] = useState(() => new Date());

  return <YearView date={date} onDateChange={setDate} />;
}
