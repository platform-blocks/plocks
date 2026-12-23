# MonthView

A month grid with event bars that span days and collapse into a "+N more" list when a day overflows.

## Metadata

- Import: `import { MonthView } from '@plocks/schedule';`
- Install: `npm install @plocks/schedule` — a separate package from `@plocks/ui`
- Since: 0.5.0
- Tags: schedule, calendar, month, events
- Docs: https://plocks.dev/components/MonthView
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/schedule/src/components/MonthView

## Props

- `maxEventsPerDay`: number = 3 — Event rows shown per day before the rest collapses into "+N more". @default 3
- `consistentWeeks`: boolean = false — Always render six week rows, so the grid keeps its height while paging. @default false
- `onDayPress`: (date: Date) => void — Called when a day is pressed (or activated from the keyboard).
- `onMorePress`: (date: Date, events: ScheduleEvent[]) => void — Called when "+N more" is pressed, instead of opening the built-in list of that day's events.
- `renderDay`: (date: Date, context: MonthDayContext) => ReactNode — Replaces the day number.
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

## Types

```ts
export interface MonthDayContext {
  /** The day is the current day. */
  today: boolean;
  /** The day belongs to the previous or next month. */
  outside: boolean;
  /** The day is a weekend day. */
  weekend: boolean;
  /** The day is outside `minDate` / `maxDate`. */
  disabled: boolean;
  /** The day is selected (`MobileMonthView`). */
  selected: boolean;
  /** Every event of the day. */
  events: ScheduleEvent[];
}
```

## Examples

### Basics

Events appear as bars in their day; multi-day events span the cells they cover.

```tsx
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
  return <MonthView events={events} />;
}
```

### Overflow

`maxEventsPerDay` caps the rows per day; the rest collapses into a "+N more" link that lists the day.

```tsx
import { MonthView, type ScheduleEvent } from '@plocks/schedule';

const at = (offset: number, hours = 0, minutes = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  date.setHours(hours, minutes, 0, 0);
  return date;
};

const events: ScheduleEvent[] = ['Standup', 'Review', 'Lunch', 'Workshop', 'Retro'].map((title, index) => ({
  id: title,
  title,
  start: at(0, 9 + index * 2),
  end: at(0, 10 + index * 2),
}));

export function Demo() {
  return <MonthView events={events} maxEventsPerDay={2} />;
}
```

### Work week

`withWeekendDays={false}` drops the weekend columns and `firstDayOfWeek` sets where the week starts.

```tsx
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
  return <MonthView events={events} withWeekendDays={false} firstDayOfWeek={1} />;
}
```

### Custom event

`renderEvent` replaces the content of an event and receives the resolved colors and time label.

```tsx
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
```
