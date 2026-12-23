import { useState } from 'react';
import { ResourceTimelineView, type ResourceEventChangeInfo, type ScheduleEvent, type ScheduleResource } from '@plocks/schedule';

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

const initial: ScheduleEvent[] = [
  { id: 1, title: 'Standup', start: at(0, 9), end: at(0, 11), resourceId: 'atrium' },
  { id: 2, title: 'Workshop', start: at(0, 12), end: at(0, 15), resourceId: 'studio', color: 'success' },
];

export function Demo() {
  const [events, setEvents] = useState(initial);
  const apply = ({ event, start, end, resourceId }: ResourceEventChangeInfo) =>
    setEvents((current) =>
      current.map((item) => (item.id === event.id ? { ...item, start, end, resourceId: resourceId ?? undefined } : item))
    );

  return (
    <ResourceTimelineView
      events={events}
      resources={resources}
      slotDuration={30}
      slotWidth={40}
      withEventsDragAndDrop
      withEventResize
      onEventDrop={apply}
      onEventResize={apply}
    />
  );
}
