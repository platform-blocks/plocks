import { ResourceTimelineView, type ScheduleEvent, type ScheduleResource } from '@plocks/schedule';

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
  { id: 2, title: 'Review', start: at(0, 9, 30), end: at(0, 11), resourceId: 'atrium', color: '#7c3aed' },
  { id: 3, title: 'Workshop', start: at(0, 10), end: at(0, 13), resourceId: 'studio', color: 'success' },
  { id: 4, title: 'Maintenance', start: at(0), end: at(0), allDay: true, resourceId: 'lab', color: 'warning' },
];

export function Demo() {
  return <ResourceTimelineView events={events} resources={resources} />;
}
