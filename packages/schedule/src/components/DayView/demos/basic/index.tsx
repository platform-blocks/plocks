import { DayView, type ScheduleEvent } from '@plocks/schedule';

const at = (offset: number, hours = 0, minutes = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  date.setHours(hours, minutes, 0, 0);
  return date;
};

const events: ScheduleEvent[] = [
  { id: 1, title: 'Standup', start: at(0, 9), end: at(0, 9, 30) },
  { id: 2, title: 'Design review', start: at(0, 10), end: at(0, 11, 30), color: 'success' },
  { id: 3, title: 'Interview', start: at(0, 10, 30), end: at(0, 11, 15), color: '#7c3aed' },
  { id: 4, title: 'Release day', start: at(0), end: at(0), allDay: true, color: 'warning' },
];

export function Demo() {
  return <DayView events={events} h={480} />;
}
