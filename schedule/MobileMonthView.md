# MobileMonthView

A compact month for phones: dots under the days that have events and the selected day listed below.

## Metadata

- Import: `import { MobileMonthView } from '@plocks/schedule';`
- Install: `npm install @plocks/schedule` — a separate package from `@plocks/ui`
- Since: 0.5.0
- Tags: schedule, calendar, month, mobile
- Docs: https://plocks.dev/components/MobileMonthView
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/schedule/src/components/MobileMonthView

## Props

- `selectedDate`: DateInput — The day whose events are listed under the grid (controlled).
- `defaultSelectedDate`: DateInput = the shown date — Initially selected day while uncontrolled. @default the shown date
- `onSelectedDateChange`: (date: Date) => void — Called when a day is selected.
- `onDayPress`: (date: Date) => void — Called when a day is pressed (after it is selected).
- `maxDots`: number = 3 — Most event dots under a day. @default 3
- `consistentWeeks`: boolean = true — Always render six week rows, so the grid keeps its height while paging. @default true
- `withAgenda`: boolean = true — Show the selected day's events under the grid. @default true
- `renderDay`: (date: Date, context: MonthDayContext) => ReactNode — Replaces the day number and its dots.
- `getDayProps`: (date: Date) => Partial<PressableProps> — Extra props for a day cell (`style`, `testID`, `onLongPress`…).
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

Each day shows a dot per event color, and pressing a day lists its events under the grid.

```tsx
import { MobileMonthView, type ScheduleEvent } from '@plocks/schedule';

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
  return <MobileMonthView events={events} maw={420} />;
}
```

### Controlled selection

`selectedDate` and `onSelectedDateChange` control the day whose events are listed.

```tsx
import { useState } from 'react';
import { MobileMonthView, type ScheduleEvent } from '@plocks/schedule';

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
  const [selected, setSelected] = useState(() => at(1));

  return <MobileMonthView events={events} selectedDate={selected} onSelectedDateChange={setSelected} maw={420} />;
}
```

### Min and max

`minDate` and `maxDate` disable the days outside the range and stop paging past it.

```tsx
import { MobileMonthView, type ScheduleEvent } from '@plocks/schedule';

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
  return <MobileMonthView events={events} minDate={at(-3)} maxDate={at(10)} maw={420} />;
}
```
