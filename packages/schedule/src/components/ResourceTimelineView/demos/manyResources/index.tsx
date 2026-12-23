import { ResourceTimelineView, type ScheduleEvent, type ScheduleResource } from '@plocks/schedule';

const at = (offset: number, hours = 0, minutes = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  date.setHours(hours, minutes, 0, 0);
  return date;
};

const resources: ScheduleResource[] = Array.from({ length: 150 }, (_, index) => ({
  id: index,
  title: `Desk ${index + 1}`,
}));

const events: ScheduleEvent[] = resources.flatMap((resource, index) => [
  { id: `${index}-a`, title: 'Booked', start: at(0, 8 + (index % 4)), end: at(0, 10 + (index % 4)), resourceId: resource.id },
  { id: `${index}-b`, title: 'Held', start: at(0, 13 + (index % 3)), end: at(0, 15 + (index % 3)), resourceId: resource.id, color: 'success' },
]);

export function Demo() {
  return <ResourceTimelineView events={events} resources={resources} minTime="07:00" maxTime="19:00" h={420} />;
}
