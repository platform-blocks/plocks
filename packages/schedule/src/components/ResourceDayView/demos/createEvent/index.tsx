import { useState } from 'react';
import { ResourceDayView, type ScheduleEvent, type ScheduleResource, type ScheduleSlot } from '@plocks/schedule';

const resources: ScheduleResource[] = [
  { id: 'atrium', title: 'Atrium', color: 'primary' },
  { id: 'studio', title: 'Studio', color: 'success' },
  { id: 'lab', title: 'Lab', color: 'warning' },
];

export function Demo() {
  const [events, setEvents] = useState<ScheduleEvent[]>([]);
  const create = ({ start, end, resourceId }: ScheduleSlot) =>
    setEvents((current) => [
      ...current,
      { id: current.length + 1, title: 'New booking', start, end, resourceId: resourceId ?? undefined },
    ]);

  return (
    <ResourceDayView
      events={events}
      resources={resources}
      businessHours={{ start: '08:00', end: '18:00' }}
      onSlotPress={create}
      h={480}
    />
  );
}
