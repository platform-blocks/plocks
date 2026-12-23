# YearView

A year as twelve mini months that mark the days with events, today and the selected day.

## Metadata

- Import: `import { YearView } from '@plocks/schedule';`
- Install: `npm install @plocks/schedule` — a separate package from `@plocks/ui`
- Since: 0.5.0
- Tags: schedule, calendar, year, events
- Docs: https://plocks.dev/components/YearView
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/schedule/src/components/YearView

## Props

- `selectedDate`: DateInput | null = the view's `date` — The day marked as selected. `null` marks none.
- `columns`: 1 | 2 | 3 | 4 — Columns of months. By default the view measures itself and uses 4, 3, 2 or 1 — as many as fit `monthMinWidth`.
- `monthMinWidth`: number = 220 — Narrowest a month gets before the view drops a column, in px. @default 220
- `onDatePress`: (date: Date) => void — Called when a day is pressed (or activated from the keyboard).
- `onMonthPress`: (month: Date) => void — Called with the first day of a month when its title is pressed. Makes the titles pressable.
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

Twelve months of the current year; a dot marks each day that has events.

```tsx
import { YearView, type ScheduleEvent } from '@plocks/schedule';

const at = (offset: number, hours = 0, minutes = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  date.setHours(hours, minutes, 0, 0);
  return date;
};

const events: ScheduleEvent[] = [
  { id: 1, title: 'Standup', start: at(0, 9), end: at(0, 9, 30) },
  { id: 2, title: 'Offsite', start: at(12), end: at(14), allDay: true },
  { id: 3, title: 'Planning', start: at(40, 10), end: at(40, 11, 30) },
  { id: 4, title: 'Release', start: at(75, 16), end: at(75, 17) },
];

export function Demo() {
  return <YearView events={events} />;
}
```

### Selected day

Control `date` to own the selected day; pressing a day reports it through `onDateChange` and `onDatePress`.

```tsx
import { useState } from 'react';
import { YearView } from '@plocks/schedule';

export function Demo() {
  const [date, setDate] = useState(() => new Date());

  return <YearView date={date} onDateChange={setDate} />;
}
```

### Open a month

`onMonthPress` makes the month titles pressable; here a title opens that month in a `MonthView`.

```tsx
import { useState } from 'react';
import { MonthView, YearView, type ScheduleEvent } from '@plocks/schedule';

const at = (offset: number, hours = 0, minutes = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  date.setHours(hours, minutes, 0, 0);
  return date;
};

const events: ScheduleEvent[] = [
  { id: 1, title: 'Standup', start: at(0, 9), end: at(0, 9, 30) },
  { id: 2, title: 'Offsite', start: at(12), end: at(14), allDay: true, color: 'warning' },
];

export function Demo() {
  const [month, setMonth] = useState<Date | null>(null);

  return month ? (
    <MonthView events={events} date={month} onDateChange={setMonth} onDayPress={() => setMonth(null)} />
  ) : (
    <YearView events={events} onMonthPress={setMonth} />
  );
}
```

### Columns and week

The months flow in as many columns as fit; `columns` fixes the count. The week can start on any day and leave the weekend out.

```tsx
import { YearView } from '@plocks/schedule';

export function Demo() {
  return <YearView columns={2} firstDayOfWeek={1} withWeekendDays={false} />;
}
```
