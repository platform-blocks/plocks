# ResourceTimelineView

Resources as rows on a horizontal time axis covering a day or a week, with stacked event bars and windowed rows.

## Metadata

- Import: `import { ResourceTimelineView } from '@plocks/schedule';`
- Install: `npm install @plocks/schedule` — a separate package from `@plocks/ui`
- Since: 0.5.0
- Tags: schedule, calendar, resources, timeline, scheduler
- Docs: https://plocks.dev/components/ResourceTimelineView
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/schedule/src/components/ResourceTimelineView

## Props

- `resources` (required): ReadonlyArray<ScheduleResource> — The resources, one row each, in display order. An event is shown in the row of every resource it names through `resourceId` / `resourceIds`. Keep the array's identity stable between renders: the layout is memoized on it.
- `withUnassigned`: boolean = false — Add a last "Unassigned" row for the events that name no listed resource. Without it those events are not shown. @default false
- `range`: 'day' | 'week' = 'day' — What the time axis covers: the day of `date`, or its week. @default 'day'
- `slotDuration`: number = 60 — Length of a slot in minutes. @default 60
- `slotLabelInterval`: number = 60 — Minutes between time labels on the axis. @default 60
- `slotWidth`: number = 64 — Width of a slot in px. Slots grow past it to fill the view when the whole axis is narrower than the room it has. @default 64
- `minTime`: TimeInput = '00:00' — First time of a day shown. @default '00:00'
- `maxTime`: TimeInput = '24:00' — Last time of a day shown. @default '24:00'
- `businessHours`: BusinessHours | BusinessHours[] — Business hours; the time outside them is shaded.
- `resourceColumnWidth`: number = 160 — Width of the pinned column of resource names, in px. @default 160
- `renderResource`: (resource: ScheduleResource | null) => ReactNode — Replaces the content of a resource's name cell. `null` is the unassigned row.
- `withCurrentTimeIndicator`: boolean = true — Show the current-time line when today is on the axis. @default true
- `scrollToCurrentTime`: boolean = true — Open scrolled to the current time when today is on the axis. @default true
- `initialScrollTime`: TimeInput = the start of business hours — Time of the first day to open at otherwise. @default the start of business hours
- `onSlotPress`: (slot: ScheduleSlot) => void — Called when an empty slot is pressed, with the slot's times and `resourceId` (`null` for the unassigned row). Makes the slots pressable.
- `withEventsDragAndDrop`: boolean = false — Let events be dragged to another time (horizontally) or another resource (vertically). Web keyboard: Alt + left / right moves in time, Alt + up / down moves to the previous / next resource. @default false
- `withEventResize`: boolean = false — Let timed events be resized from their end edge. Web keyboard: Alt + Shift + left / right. @default false
- `onEventDrop`: (info: ResourceEventChangeInfo) => void — Called when an event was dropped at a new time or on another resource (`resourceId`; `null` is the unassigned row). Update `events` to apply it.
- `onEventResize`: (info: ResourceEventChangeInfo) => void — Called when an event was resized. Update `events` to apply it.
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

Resources are rows and time runs across. Events that overlap stack inside their row, which grows to hold them.

```tsx
import { ResourceTimelineView, type ScheduleEvent, type ScheduleResource } from '@plocks/schedule';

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
  { id: 2, title: 'Review', start: at(0, 9, 30), end: at(0, 11), resourceId: 'atrium', color: '#7c3aed' },
  { id: 3, title: 'Workshop', start: at(0, 10), end: at(0, 13), resourceId: 'studio', color: 'success' },
  { id: 4, title: 'Maintenance', start: at(0), end: at(0), allDay: true, resourceId: 'lab', color: 'warning' },
];

export function Demo() {
  return <ResourceTimelineView events={events} resources={resources} />;
}
```

### Week of office hours

`range="week"` puts the whole week on the axis. Hidden hours and hidden weekend days take no room, and `slotWidth` sets the scale.

```tsx
import { ResourceTimelineView, type ScheduleEvent, type ScheduleResource } from '@plocks/schedule';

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
  { id: 2, title: 'Workshop', start: at(1, 10), end: at(1, 15), resourceId: 'studio', color: 'success' },
  { id: 3, title: 'Audit', start: at(0, 14), end: at(2, 11), resourceId: 'lab', color: 'warning' },
];

export function Demo() {
  return (
    <ResourceTimelineView
      events={events}
      resources={resources}
      range="week"
      withWeekendDays={false}
      minTime="08:00"
      maxTime="18:00"
      businessHours={{ start: '09:00', end: '17:00' }}
      slotWidth={40}
    />
  );
}
```

### Drag and resize

Drag a bar sideways to change its time and up or down to change its resource; drag its end edge to resize. On web, Alt + arrow keys do the same.

```tsx
import { useState } from 'react';
import { ResourceTimelineView, type ResourceEventChangeInfo, type ScheduleEvent, type ScheduleResource } from '@plocks/schedule';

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
  { id: 1, title: 'Standup', start: at(0, 9), end: at(0, 11), resourceId: 'atrium' },
  { id: 2, title: 'Workshop', start: at(0, 12), end: at(0, 15), resourceId: 'studio', color: 'success' },
];

export function Demo() {
  const [events, setEvents] = useState(initial);
  const apply = ({ event, start, end, resourceId }: ResourceEventChangeInfo) =>
    setEvents((current) =>
      current.map((item) => (item.id === event.id ? { ...item, start, end, resourceId: resourceId ?? undefined } : item))
    );

  return (
    <ResourceTimelineView
      events={events}
      resources={resources}
      slotDuration={30}
      slotWidth={40}
      withEventsDragAndDrop
      withEventResize
      onEventDrop={apply}
      onEventResize={apply}
    />
  );
}
```

### Many resources

With a height the view scrolls inside itself and renders only the rows near the viewport, so a long list of resources stays quick.

```tsx
import { ResourceTimelineView, type ScheduleEvent, type ScheduleResource } from '@plocks/schedule';

const at = (offset: number, hours = 0, minutes = 0) => {
  const date = new Date();
  date.setDate(date.getDate() + offset);
  date.setHours(hours, minutes, 0, 0);
  return date;
};

const resources: ScheduleResource[] = Array.from({ length: 150 }, (_, index) => ({
  id: index,
  title: `Desk ${index + 1}`,
}));

const events: ScheduleEvent[] = resources.flatMap((resource, index) => [
  { id: `${index}-a`, title: 'Booked', start: at(0, 8 + (index % 4)), end: at(0, 10 + (index % 4)), resourceId: resource.id },
  { id: `${index}-b`, title: 'Held', start: at(0, 13 + (index % 3)), end: at(0, 15 + (index % 3)), resourceId: resource.id, color: 'success' },
]);

export function Demo() {
  return <ResourceTimelineView events={events} resources={resources} minTime="07:00" maxTime="19:00" h={420} />;
}
```
