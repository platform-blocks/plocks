import { MonthView, type ScheduleEvent } from '@plocks/schedule';

const at = (offset: number, hours = 0, minutes = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  date.setHours(hours, minutes, 0, 0);
  return date;
};

const events: ScheduleEvent[] = ['Standup', 'Review', 'Lunch', 'Workshop', 'Retro'].map((title, index) => ({
  id: title,
  title,
  start: at(0, 9 + index * 2),
  end: at(0, 10 + index * 2),
}));

export function Demo() {
  return <MonthView events={events} maxEventsPerDay={2} />;
}
