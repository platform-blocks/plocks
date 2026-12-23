import { useState } from 'react';
import { Schedule, type EventChangeInfo, type ScheduleEvent } from '@plocks/schedule';

const at = (offset: number, hours = 0, minutes = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  date.setHours(hours, minutes, 0, 0);
  return date;
};

const initial: ScheduleEvent[] = [
  { id: 1, title: 'Standup', start: at(0, 9), end: at(0, 10) },
  { id: 2, title: 'Design review', start: at(1, 13), end: at(1, 15), color: 'success' },
];

export function Demo() {
  const [events, setEvents] = useState(initial);
  const apply = ({ event, start, end }: EventChangeInfo) =>
    setEvents((current) => current.map((item) => (item.id === event.id ? { ...item, start, end } : item)));

  return (
    <Schedule
      events={events}
      defaultView="week"
      withEventsDragAndDrop
      withEventResize
      onEventDrop={apply}
      onEventResize={apply}
      h={560}
    />
  );
}
