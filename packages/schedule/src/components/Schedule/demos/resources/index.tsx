import { Schedule, type ScheduleEvent, type ScheduleResource } from '@plocks/schedule';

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
  { id: 2, title: 'Workshop', start: at(0, 11), end: at(0, 13), resourceId: 'studio', color: 'success' },
  { id: 3, title: 'Audit', start: at(2), end: at(3), allDay: true, resourceId: 'lab', color: 'warning' },
];

export function Demo() {
  return (
    <Schedule
      events={events}
      resources={resources}
      views={['month', 'year', 'resource-day', 'resource-timeline']}
      defaultView="resource-timeline"
      h={520}
    />
  );
}
