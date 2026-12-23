import { useState } from 'react';
import { Schedule, type ScheduleEvent, type ScheduleViewType } from '@plocks/schedule';

const at = (offset: number, hours = 0, minutes = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  date.setHours(hours, minutes, 0, 0);
  return date;
};

const events: ScheduleEvent[] = [
  { id: 1, title: 'Standup', start: at(0, 9), end: at(0, 9, 30) },
  { id: 2, title: 'Design review', start: at(0, 14), end: at(0, 15), color: 'success' },
  { id: 3, title: 'Offsite', start: at(1), end: at(2), allDay: true, color: 'warning' },
  { id: 4, title: 'Planning', start: at(3, 10), end: at(3, 11, 30), color: '#7c3aed' },
];

export function Demo() {
  const [view, setView] = useState<ScheduleViewType>('week');
  const [date, setDate] = useState(() => new Date());

  return (
    <Schedule
      events={events}
      views={['week', 'agenda']}
      view={view}
      onViewChange={setView}
      date={date}
      onDateChange={setDate}
      h={560}
    />
  );
}
