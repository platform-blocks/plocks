# AgendaView

Events grouped by day in a virtualized list with sticky day headers and an empty state.

## Metadata

- Import: `import { AgendaView } from '@plocks/schedule';`
- Install: `npm install @plocks/schedule` — a separate package from `@plocks/ui`
- Since: 0.5.0
- Tags: schedule, agenda, list, events
- Docs: https://plocks.dev/components/AgendaView
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/schedule/src/components/AgendaView

## Props

- `numberOfDays`: number = 30 — Days listed from the shown date. @default 30
- `hideEmptyDays`: boolean = true — Leave out days without events. @default true
- `stickyDayHeaders`: boolean = true — Keep the day header pinned while its events scroll. @default true
- `renderDayHeader`: (date: Date, context: { today: boolean; count: number }) => ReactNode — Replaces the day header.
- `emptyState`: ReactElement | null — Shown when the period has no events, instead of the built-in `EmptyState`.
- `refreshing`: boolean — Pull-to-refresh: whether a refresh is in flight.
- `onRefresh`: () => void — Pull-to-refresh: called when the list is pulled.
- `listProps`: Partial<Omit<SectionListProps<DaySegment, AgendaSection>, 'sections' | 'renderItem' | 'renderSectionHeader'>> — Extra props for the underlying `SectionList` (`onEndReached`, `contentContainerStyle`…).
- `events`: ReadonlyArray<ScheduleEvent> — Events to show. Keep the array's identity stable between renders: the layout is memoized on it.
- `date`: DateInput — The date the view shows (controlled).
- `defaultDate`: DateInput = today — Initial date while uncontrolled. @default today
- `onDateChange`: (date: Date) => void — Called when the view moves to another date.
- `locale`: string = the provider's locale — BCP 47 locale for names and times. @default the provider's locale
- `firstDayOfWeek`: number = the locale's — First day of the week, `0` (Sunday) – `6` (Saturday). @default the locale's
- `weekendDays`: readonly number[] = [0, 6] — Days treated as the weekend. @default [0, 6]
- `withWeekendDays`: boolean = true — Show weekend days. @default true
- `highlightToday`: boolean = true — Mark the current day. @default true
- `minDate`: DateInput — Earliest day that can be reached.
- `maxDate`: DateInput — Latest day that can be reached.
- `labels`: Partial<ScheduleLabels> — Overrides for the built-in strings.
- `renderEvent`: RenderEvent — Custom event content; the pressable wrapper and its accessible name stay in place.
- `onEventPress`: (event: ScheduleEvent) => void — Called when an event is pressed.
- `withHeader`: boolean = true — Show the title with previous / next / today controls. @default true
- `w`: DimensionProp — Width
- `h`: DimensionProp — Height
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`

Also accepts the shared props — base (`style` `testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`), visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`): https://plocks.dev/llms/guides/shared-props.md

## Examples

### Basics

Events are listed under the day they fall on; a multi-day event appears under each of its days.

```tsx
import { AgendaView, type ScheduleEvent } from '@plocks/schedule';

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
  return <AgendaView events={events} mah={420} />;
}
```

### Empty days

`numberOfDays` sets the length of the period and `hideEmptyDays={false}` keeps the days without events.

```tsx
import { AgendaView, type ScheduleEvent } from '@plocks/schedule';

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
  return <AgendaView events={events} numberOfDays={7} hideEmptyDays={false} mah={420} />;
}
```

### Pull to refresh

`refreshing` and `onRefresh` are handed to the underlying list for pull-to-refresh on touch devices.

```tsx
import { useState } from 'react';
import { AgendaView, type ScheduleEvent } from '@plocks/schedule';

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
  const [refreshing, setRefreshing] = useState(false);
  const refresh = () => {
    setRefreshing(true);
    setTimeout(() => setRefreshing(false), 1000);
  };

  return <AgendaView events={events} refreshing={refreshing} onRefresh={refresh} mah={420} />;
}
```
