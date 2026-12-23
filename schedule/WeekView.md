# WeekView

A week on a vertical time grid whose day columns scroll sideways on narrow screens beside a fixed time gutter.

## Metadata

- Import: `import { WeekView } from '@plocks/schedule';`
- Install: `npm install @plocks/schedule` — a separate package from `@plocks/ui`
- Since: 0.5.0
- Tags: schedule, calendar, week, time-grid
- Docs: https://plocks.dev/components/WeekView
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/schedule/src/components/WeekView

## Props

- `dayColumnMinWidth`: number = 96 — Narrowest a day column gets, in px. When the columns no longer fit, the days scroll sideways while the time gutter stays in place.
- `slotDuration`: number = 30 — Length of a slot in minutes. @default 30
- `slotLabelInterval`: number = 60 — Minutes between time labels in the gutter. @default 60
- `slotHeight`: number = 24 — Height of a slot in px. @default 24
- `minTime`: TimeInput = '00:00' — First time shown. @default '00:00'
- `maxTime`: TimeInput = '24:00' — Last time shown. @default '24:00'
- `businessHours`: BusinessHours | BusinessHours[] — Business hours; the time outside them is shaded. Times are exact (`'08:30'`, or minutes such as `510`) and need not fall on a slot.
- `withAllDayRow`: boolean = true — Show the all-day row above the grid. @default true
- `withCurrentTimeIndicator`: boolean = true — Show the current-time line on today's column. @default true
- `scrollToCurrentTime`: boolean = true — Open scrolled to the current time when today is shown. @default true
- `initialScrollTime`: TimeInput = the start of business hours — Time to open at when today is not shown (or `scrollToCurrentTime` is off). @default the start of business hours
- `onSlotPress`: (slot: ScheduleSlot) => void — Called when an empty slot is pressed — the place to create an event. Makes the slots pressable.
- `onDayPress`: (date: Date) => void — Called when a day header is pressed.
- `withEventsDragAndDrop`: boolean = false — Let timed events be dragged to another time or day. Web keyboard: Alt + arrow keys. @default false
- `withEventResize`: boolean = false — Let timed events be resized from their bottom edge. Web keyboard: Alt + Shift + up / down. @default false
- `onEventDrop`: (info: EventChangeInfo) => void — Called when an event was dropped at a new time. Update `events` to apply it.
- `onEventResize`: (info: EventChangeInfo) => void — Called when an event was resized. Update `events` to apply it.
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

Seven day columns share one time gutter; on a narrow screen the days scroll sideways while the gutter stays put.

```tsx
import { WeekView, type ScheduleEvent } from '@plocks/schedule';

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
  return <WeekView events={events} h={480} />;
}
```

### Work week

`withWeekendDays={false}` shows five columns; combine it with `minTime`, `maxTime` and `businessHours` for a working week.

```tsx
import { WeekView, type ScheduleEvent } from '@plocks/schedule';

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
    <WeekView
      events={events}
      withWeekendDays={false}
      firstDayOfWeek={1}
      minTime="07:00"
      maxTime="19:00"
      businessHours={{ start: '09:00', end: '17:00' }}
      h={480}
    />
  );
}
```

### Drag and drop

Drag an event to another time or day, or pull its bottom edge to resize it; both snap to `slotDuration`.

```tsx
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
```
