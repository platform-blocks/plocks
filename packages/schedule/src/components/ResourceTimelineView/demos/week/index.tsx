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
  { id: 2, title: 'Workshop', start: at(1, 10), end: at(1, 15), resourceId: 'studio', color: 'success' },
  { id: 3, title: 'Audit', start: at(0, 14), end: at(2, 11), resourceId: 'lab', color: 'warning' },
];

export function Demo() {
  return (
    <ResourceTimelineView
      events={events}
      resources={resources}
      range="week"
      withWeekendDays={false}
      minTime="08:00"
      maxTime="18:00"
      businessHours={{ start: '09:00', end: '17:00' }}
      slotWidth={40}
    />
  );
}
