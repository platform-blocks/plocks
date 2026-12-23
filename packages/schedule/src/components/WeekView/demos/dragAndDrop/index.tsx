import { useState } from 'react';
import { WeekView, type EventChangeInfo, type ScheduleEvent } from '@plocks/schedule';

const at = (offset: number, hours = 0, minutes = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  date.setHours(hours, minutes, 0, 0);
  return date;
};

const initial: ScheduleEvent[] = [
  { id: 1, title: 'Standup', start: at(0, 9), end: at(0, 10) },
  { id: 2, title: 'Workshop', start: at(0, 13), end: at(0, 15), color: 'success' },
];

export function Demo() {
  const [events, setEvents] = useState(initial);
  const apply = ({ event, start, end }: EventChangeInfo) =>
    setEvents((current) => current.map((item) => (item.id === event.id ? { ...item, start, end } : item)));

  return (
    <WeekView
      events={events}
      slotDuration={15}
      withEventsDragAndDrop
      withEventResize
      onEventDrop={apply}
      onEventResize={apply}
      h={480}
    />
  );
}
