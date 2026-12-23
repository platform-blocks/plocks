import { useState } from 'react';
import { DayView, type ScheduleEvent } from '@plocks/schedule';

export function Demo() {
  const [events, setEvents] = useState<ScheduleEvent[]>([]);

  return (
    <DayView
      events={events}
      slotDuration={60}
      onSlotPress={({ start, end }) =>
        setEvents((current) => [...current, { id: current.length + 1, title: 'New event', start, end }])
      }
      h={480}
    />
  );
}
