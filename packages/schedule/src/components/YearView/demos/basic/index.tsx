import { YearView, type ScheduleEvent } from '@plocks/schedule';

const at = (offset: number, hours = 0, minutes = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  date.setHours(hours, minutes, 0, 0);
  return date;
};

const events: ScheduleEvent[] = [
  { id: 1, title: 'Standup', start: at(0, 9), end: at(0, 9, 30) },
  { id: 2, title: 'Offsite', start: at(12), end: at(14), allDay: true },
  { id: 3, title: 'Planning', start: at(40, 10), end: at(40, 11, 30) },
  { id: 4, title: 'Release', start: at(75, 16), end: at(75, 17) },
];

export function Demo() {
  return <YearView events={events} />;
}
