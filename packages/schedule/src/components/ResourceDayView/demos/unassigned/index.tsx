import { ResourceDayView, type ScheduleEvent, type ScheduleResource } from '@plocks/schedule';

const at = (offset: number, hours = 0, minutes = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  date.setHours(hours, minutes, 0, 0);
  return date;
};

const resources: ScheduleResource[] = [
  { id: 'ana', title: 'Ana' },
  { id: 'ben', title: 'Ben' },
];

const events: ScheduleEvent[] = [
  { id: 1, title: 'Site visit', start: at(0, 9), end: at(0, 11), resourceId: 'ana' },
  { id: 2, title: 'Install', start: at(0, 10), end: at(0, 12), resourceId: 'ben', color: 'success' },
  { id: 3, title: 'Callback', start: at(0, 13), end: at(0, 14), color: 'warning' },
];

export function Demo() {
  return <ResourceDayView events={events} resources={resources} withUnassigned h={480} />;
}
