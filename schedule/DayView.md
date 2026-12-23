# DayView

One day on a vertical time grid with an all-day row, side-by-side overlapping events and a current-time line.

## Metadata

- Import: `import { DayView } from '@plocks/schedule';`
- Install: `npm install @plocks/schedule` — a separate package from `@plocks/ui`
- Since: 0.5.0
- Tags: schedule, calendar, day, time-grid
- Docs: https://plocks.dev/components/DayView
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/schedule/src/components/DayView

## Props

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

Overlapping events share the width of the day, all-day events sit in the row above, and the grid opens at the current time.

```tsx
import { DayView, type ScheduleEvent } from '@plocks/schedule';

const at = (offset: number, hours = 0, minutes = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  date.setHours(hours, minutes, 0, 0);
  return date;
};

const events: ScheduleEvent[] = [
  { id: 1, title: 'Standup', start: at(0, 9), end: at(0, 9, 30) },
  { id: 2, title: 'Design review', start: at(0, 10), end: at(0, 11, 30), color: 'success' },
  { id: 3, title: 'Interview', start: at(0, 10, 30), end: at(0, 11, 15), color: '#7c3aed' },
  { id: 4, title: 'Release day', start: at(0), end: at(0), allDay: true, color: 'warning' },
];

export function Demo() {
  return <DayView events={events} h={480} />;
}
```

### Business hours

`businessHours` shades the closed time at exact minutes, `minTime` and `maxTime` trim the grid, and `slotDuration` sets its resolution.

```tsx
import { DayView, type ScheduleEvent } from '@plocks/schedule';

const at = (offset: number, hours = 0, minutes = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  date.setHours(hours, minutes, 0, 0);
  return date;
};

const events: ScheduleEvent[] = [
  { id: 1, title: 'Standup', start: at(0, 9), end: at(0, 9, 30) },
  { id: 2, title: 'Design review', start: at(0, 10), end: at(0, 11, 30), color: 'success' },
  { id: 3, title: 'Interview', start: at(0, 10, 30), end: at(0, 11, 15), color: '#7c3aed' },
  { id: 4, title: 'Release day', start: at(0), end: at(0), allDay: true, color: 'warning' },
];

export function Demo() {
  return (
    <DayView
      events={events}
      minTime="07:00"
      maxTime="20:00"
      slotDuration={15}
      businessHours={{ start: '08:30', end: '17:30' }}
      h={480}
    />
  );
}
```

### Create on press

`onSlotPress` receives the pressed slot, which is enough to create an event at that time.

```tsx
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
```
