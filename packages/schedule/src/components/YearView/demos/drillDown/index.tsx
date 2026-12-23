import { useState } from 'react';
import { MonthView, YearView, type ScheduleEvent } from '@plocks/schedule';

const at = (offset: number, hours = 0, minutes = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  date.setHours(hours, minutes, 0, 0);
  return date;
};

const events: ScheduleEvent[] = [
  { id: 1, title: 'Standup', start: at(0, 9), end: at(0, 9, 30) },
  { id: 2, title: 'Offsite', start: at(12), end: at(14), allDay: true, color: 'warning' },
];

export function Demo() {
  const [month, setMonth] = useState<Date | null>(null);

  return month ? (
    <MonthView events={events} date={month} onDateChange={setMonth} onDayPress={() => setMonth(null)} />
  ) : (
    <YearView events={events} onMonthPress={setMonth} />
  );
}
