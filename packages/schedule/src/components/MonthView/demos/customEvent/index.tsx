import { Text } from '@plocks/ui';
import { MonthView, type ScheduleEvent } from '@plocks/schedule';

const at = (offset: number, hours = 0, minutes = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  date.setHours(hours, minutes, 0, 0);
  return date;
};

const events: ScheduleEvent[] = [
  { id: 1, title: 'Standup', start: at(0, 9), end: at(0, 9, 30) },
  { id: 2, title: 'Design review', start: at(0, 14), end: at(0, 15), color: 'success' },
  { id: 3, title: 'Offsite', start: at(1), end: at(2), allDay: true, color: 'warning' },
  { id: 4, title: 'Planning', start: at(3, 10), end: at(3, 11, 30), color: '#7c3aed' },
];

export function Demo() {
  return (
    <MonthView
      events={events}
      renderEvent={(event, { textColor, allDay }) => (
        <Text size="xs" fw="bold" c={textColor} numberOfLines={1}>
          {allDay ? event.title.toUpperCase() : event.title}
        </Text>
      )}
    />
  );
}
