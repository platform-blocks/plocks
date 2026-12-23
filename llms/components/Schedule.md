# Schedule

An event calendar with a header and day, week, month, year, agenda and resource views over one date and one set of events.

## Metadata

- Import: `import { Schedule } from '@plocks/schedule';`
- Install: `npm install @plocks/schedule` — a separate package from `@plocks/ui`
- Since: 0.5.0
- Tags: schedule, calendar, events, agenda
- Docs: https://plocks.dev/components/Schedule
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/schedule/src/components/Schedule

## Props

- `view`: 'day' | 'week' | 'month' | 'year' | 'agenda' | 'resource-day' | 'resource-timeline' — The view shown (controlled).
- `defaultView`: 'day' | 'week' | 'month' | 'year' | 'agenda' | 'resource-day' | 'resource-timeline' = 'month' — Initial view while uncontrolled. @default 'month'
- `onViewChange`: (view: ScheduleViewType) => void — Called when the view changes.
- `views`: ScheduleViewType[] = ['day', 'week', 'month', 'agenda'] — Views offered by the switcher, in order. `'year'`, `'resource-day'` and `'resource-timeline'` are offered only when listed here, and the two resource views only while `resources` is set.
- `resources`: ReadonlyArray<ScheduleResource> — Resources (rooms, people…) of the `'resource-day'` and `'resource-timeline'` views. Events name theirs through `resourceId` / `resourceIds`. Keep the array's identity stable between renders.
- `withUnassigned`: boolean = false — Resource views: add an "Unassigned" column / row for the events that name no listed resource. Without it those events are not shown there. @default false
- `yearDayPressView`: 'day' | 'month' = 'day' — The view a day of the year view opens (when it is among `views`). @default 'day'
- `compact`: boolean — Use the phone layout: the month becomes `MobileMonthView` (dots and the selected day's events) and the header wraps. By default this follows the viewport — on below the `md` breakpoint.
- `headerSection`: ReactNode — Content at the end of the header, after the view switcher.
- `monthViewProps`: ViewOnly<MonthViewProps> — Extra props for the month view.
- `mobileMonthViewProps`: ViewOnly<MobileMonthViewProps> — Extra props for the phone month view.
- `weekViewProps`: ViewOnly<WeekViewProps> — Extra props for the week view.
- `dayViewProps`: ViewOnly<TimeGridViewProps> — Extra props for the day view.
- `agendaViewProps`: ViewOnly<AgendaViewProps> — Extra props for the agenda view.
- `yearViewProps`: ViewOnly<YearViewProps> — Extra props for the year view.
- `resourceDayViewProps`: ViewOnly<Omit<ResourceDayViewProps, 'resources'>> — Extra props for the resource day view.
- `resourceTimelineViewProps`: ViewOnly<Omit<ResourceTimelineViewProps, 'resources'>> — Extra props for the resource timeline view (`range: 'week'`, `slotWidth`…).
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

## Types

```ts
type ViewOnly<T> = Partial<Omit<T, 'events' | 'date' | 'defaultDate' | 'onDateChange' | 'withHeader'>>;
```

## Examples

### Basics

Pass `events` and the schedule renders a header with a view switcher; on phone-sized viewports the month becomes the compact dot layout.

```tsx
import { Schedule, type ScheduleEvent } from '@plocks/schedule';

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
  return <Schedule events={events} h={560} />;
}
```

### Views

`views` limits the switcher, while `view` and `date` with their change handlers control what is shown.

```tsx
import { useState } from 'react';
import { Schedule, type ScheduleEvent, type ScheduleViewType } from '@plocks/schedule';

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
  const [view, setView] = useState<ScheduleViewType>('week');
  const [date, setDate] = useState(() => new Date());

  return (
    <Schedule
      events={events}
      views={['week', 'agenda']}
      view={view}
      onViewChange={setView}
      date={date}
      onDateChange={setDate}
      h={560}
    />
  );
}
```

### Drag and drop

`withEventsDragAndDrop` and `withEventResize` report new times through `onEventDrop` and `onEventResize`; apply them to your events. On web, Alt with the arrow keys moves a focused event and Alt + Shift resizes it.

```tsx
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
```

### Year and resource views

List `year`, `resource-day` and `resource-timeline` in `views` to add them to the switcher; the two resource views need `resources`.

```tsx
import { Schedule, type ScheduleEvent, type ScheduleResource } from '@plocks/schedule';

const at = (offset: number, hours = 0, minutes = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  date.setHours(hours, minutes, 0, 0);
  return date;
};

const resources: ScheduleResource[] = [
  { id: 'atrium', title: 'Atrium', color: 'primary' },
  { id: 'studio', title: 'Studio', color: 'success' },
  { id: 'lab', title: 'Lab', color: 'warning' },
];

const events: ScheduleEvent[] = [
  { id: 1, title: 'Standup', start: at(0, 9), end: at(0, 10), resourceId: 'atrium' },
  { id: 2, title: 'Workshop', start: at(0, 11), end: at(0, 13), resourceId: 'studio', color: 'success' },
  { id: 3, title: 'Audit', start: at(2), end: at(3), allDay: true, resourceId: 'lab', color: 'warning' },
];

export function Demo() {
  return (
    <Schedule
      events={events}
      resources={resources}
      views={['month', 'year', 'resource-day', 'resource-timeline']}
      defaultView="resource-timeline"
      h={520}
    />
  );
}
```
