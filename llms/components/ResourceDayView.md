# ResourceDayView

One day with a time-grid column per resource beside a shared time gutter, with drag and drop between resources.

## Metadata

- Import: `import { ResourceDayView } from '@plocks/schedule';`
- Install: `npm install @plocks/schedule` — a separate package from `@plocks/ui`
- Since: 0.5.0
- Tags: schedule, calendar, resources, day, time-grid
- Docs: https://plocks.dev/components/ResourceDayView
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/schedule/src/components/ResourceDayView

## Props

- `resources` (required): ReadonlyArray<ScheduleResource> — The resources, one column each, in display order. An event is shown in the column of every resource it names through `resourceId` / `resourceIds`. Keep the array's identity stable between renders: the layout is memoized on it.
- `withUnassigned`: boolean = false — Add a last "Unassigned" column for the events that name no listed resource. Without it those events are not shown. @default false
- `resourceColumnMinWidth`: number = 140 — Narrowest a resource column gets, in px. When the columns no longer fit, they scroll sideways while the time gutter stays in place.
- `onEventDrop`: (info: ResourceEventChangeInfo) => void — Called when an event was dropped at a new time or on another resource (`resourceId`; `null` is the unassigned column). Update `events` to apply it.
- `onEventResize`: (info: ResourceEventChangeInfo) => void — Called when an event was resized. Update `events` to apply it.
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
- `withEventsDragAndDrop`: boolean = false — Let timed events be dragged to another time or day. Web keyboard: Alt + arrow keys. @default false
- `withEventResize`: boolean = false — Let timed events be resized from their bottom edge. Web keyboard: Alt + Shift + up / down. @default false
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

Each resource gets a column of the day. An event with several `resourceIds` appears under each of them.

```tsx
import { ResourceDayView, type ScheduleEvent, type ScheduleResource } from '@plocks/schedule';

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
  { id: 2, title: 'Workshop', start: at(0, 9, 30), end: at(0, 12), resourceId: 'studio', color: 'success' },
  { id: 3, title: 'All hands', start: at(0, 13), end: at(0, 14), resourceIds: ['atrium', 'studio'] },
  { id: 4, title: 'Maintenance', start: at(0), end: at(0), allDay: true, resourceId: 'lab', color: 'warning' },
];

export function Demo() {
  return <ResourceDayView events={events} resources={resources} h={480} />;
}
```

### Unassigned events

Events that name no listed resource are left out; `withUnassigned` adds a column that collects them.

```tsx
import { ResourceDayView, type ScheduleEvent, type ScheduleResource } from '@plocks/schedule';

const at = (offset: number, hours = 0, minutes = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  date.setHours(hours, minutes, 0, 0);
  return date;
};

const resources: ScheduleResource[] = [
  { id: 'ana', title: 'Ana' },
  { id: 'ben', title: 'Ben' },
];

const events: ScheduleEvent[] = [
  { id: 1, title: 'Site visit', start: at(0, 9), end: at(0, 11), resourceId: 'ana' },
  { id: 2, title: 'Install', start: at(0, 10), end: at(0, 12), resourceId: 'ben', color: 'success' },
  { id: 3, title: 'Callback', start: at(0, 13), end: at(0, 14), color: 'warning' },
];

export function Demo() {
  return <ResourceDayView events={events} resources={resources} withUnassigned h={480} />;
}
```

### Drag between resources

Drag an event to another time or another resource; `onEventDrop` reports the new `resourceId`. On web, Alt + arrow keys do the same.

```tsx
import { useState } from 'react';
import { ResourceDayView, type ResourceEventChangeInfo, type ScheduleEvent, type ScheduleResource } from '@plocks/schedule';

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

const initial: ScheduleEvent[] = [
  { id: 1, title: 'Standup', start: at(0, 9), end: at(0, 10), resourceId: 'atrium' },
  { id: 2, title: 'Workshop', start: at(0, 11), end: at(0, 13), resourceId: 'studio', color: 'success' },
];

export function Demo() {
  const [events, setEvents] = useState(initial);
  const apply = ({ event, start, end, resourceId }: ResourceEventChangeInfo) =>
    setEvents((current) =>
      current.map((item) => (item.id === event.id ? { ...item, start, end, resourceId: resourceId ?? undefined } : item))
    );

  return (
    <ResourceDayView
      events={events}
      resources={resources}
      withEventsDragAndDrop
      withEventResize
      onEventDrop={apply}
      onEventResize={apply}
      h={480}
    />
  );
}
```

### Create in a resource

`onSlotPress` reports the pressed slot together with its `resourceId`. The time outside `businessHours` is shaded.

```tsx
import { useState } from 'react';
import { ResourceDayView, type ScheduleEvent, type ScheduleResource, type ScheduleSlot } from '@plocks/schedule';

const resources: ScheduleResource[] = [
  { id: 'atrium', title: 'Atrium', color: 'primary' },
  { id: 'studio', title: 'Studio', color: 'success' },
  { id: 'lab', title: 'Lab', color: 'warning' },
];

export function Demo() {
  const [events, setEvents] = useState<ScheduleEvent[]>([]);
  const create = ({ start, end, resourceId }: ScheduleSlot) =>
    setEvents((current) => [
      ...current,
      { id: current.length + 1, title: 'New booking', start, end, resourceId: resourceId ?? undefined },
    ]);

  return (
    <ResourceDayView
      events={events}
      resources={resources}
      businessHours={{ start: '08:00', end: '18:00' }}
      onSlotPress={create}
      h={480}
    />
  );
}
```
