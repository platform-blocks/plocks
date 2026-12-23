import { ResourceDayView, type ScheduleEvent, type ScheduleResource } from '@plocks/schedule';

const at = (offset: number, hours = 0, minutes = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  date.setHours(hours, minutes, 0, 0);
  return date;
};

const resources: ScheduleResource[] = [
  { id: 'atrium', title: 'Atrium', color: 'primary' },
  { id: 'studio', title: 'Studio', color: 'success' },
  { id: 'lab', title: 'Lab', color: 'warning' },
];

const events: ScheduleEvent[] = [
  { id: 1, title: 'Standup', start: at(0, 9), end: at(0, 10), resourceId: 'atrium' },
  { id: 2, title: 'Workshop', start: at(0, 9, 30), end: at(0, 12), resourceId: 'studio', color: 'success' },
  { id: 3, title: 'All hands', start: at(0, 13), end: at(0, 14), resourceIds: ['atrium', 'studio'] },
  { id: 4, title: 'Maintenance', start: at(0), end: at(0), allDay: true, resourceId: 'lab', color: 'warning' },
];

export function Demo() {
  return <ResourceDayView events={events} resources={resources} h={480} />;
}
