<p align="center">
  <a href="https://plocks.dev/" rel="noopener" target="_blank"><img height="64" src="https://raw.githubusercontent.com/platform-blocks/plocks/main/brand/png/mark.png" alt="plocks"/></a>
</p>

<h1 align="center">@plocks/schedule</h1>

<div align="center">

[![license](https://img.shields.io/badge/license-MIT-blue.svg)](https://github.com/platform-blocks/plocks/blob/HEAD/LICENSE)
[![npm](https://img.shields.io/npm/v/@plocks/schedule)](https://www.npmjs.com/package/@plocks/schedule)

</div>

Event calendar for plocks: month, week, day, year, agenda and resource views for iOS, Android and web. Part of [plocks](https://plocks.dev/): it builds on `@plocks/ui` and reads the same theme.

Contains `Schedule`, `MonthView`, `MobileMonthView`, `AgendaView`, `DayView`, `WeekView`, `YearView`, `ResourceDayView` and `ResourceTimelineView`.

`Schedule` puts a header (title, previous / next / today, view switcher) over the views and shows the month as `MobileMonthView` on phone-sized viewports. Each view also works on its own. The day and week views lay overlapping events out side by side, shade the time outside `businessHours`, draw the current time, and can let events be dragged and resized with slot snapping (`withEventsDragAndDrop`, `withEventResize`; Alt + arrow keys on web).

`YearView` shows the twelve months of a year, in as many columns as fit the width it is given, with a dot on every day that has events. It indexes the events by day once, so a few thousand of them stay cheap.

### Resources

Pass `resources` — `{ id, title, color? }` — and name them from the events through `resourceId` (or `resourceIds` for several). Two views lay events out by resource:

- `ResourceDayView`: one day with a time-grid column per resource beside a shared time gutter. The columns scroll sideways when they do not fit, and each has its own all-day cell.
- `ResourceTimelineView`: resources as rows with time running across one day or a week (`range`). Overlapping events stack inside their row, the resource names stay pinned, and only the rows near the viewport are rendered — give the view a height so it has a viewport to window against.

**Unassigned events.** An event that names no listed resource is not shown by the resource views. Set `withUnassigned` to add a trailing "Unassigned" column / row that collects those events; its resource id is `null` in every callback.

Both views report the resource of a pressed slot (`onSlotPress` → `slot.resourceId`) and, with `withEventsDragAndDrop` / `withEventResize`, let an event be dragged to another time or another resource: `onEventDrop` and `onEventResize` receive `{ event, start, end, resourceId, previousResourceId }`. On web the keyboard does the same — in `ResourceDayView` Alt + left / right moves to the neighbouring resource and Alt + up / down in time; in `ResourceTimelineView` Alt + up / down moves between resources and Alt + left / right in time; Alt + Shift + the time keys resizes.

In `Schedule`, the year and resource views join the switcher when `views` lists them (`'year'`, `'resource-day'`, `'resource-timeline'`); the two resource views are offered only while `resources` is set.

```tsx
<Schedule
  events={events}
  resources={[{ id: 'atrium', title: 'Atrium' }, { id: 'studio', title: 'Studio' }]}
  views={['month', 'year', 'resource-day', 'resource-timeline']}
  h={600}
/>
```

### Events

Events are plain objects — `{ id, title, start, end, allDay?, color?, resourceId?, resourceIds?, data? }` — whose dates are `Date`s, ISO strings or timestamps. `color` takes a theme palette name or any CSS color; the text on it is chosen for contrast. Keep the `events` array's identity stable between renders: the layout is memoized on it.

Every built-in string can be replaced through the `labels` prop, or translated once for the whole app under the `plocks.schedule.*` keys of the `PlocksProvider` i18n resources. Names and times follow `locale`, and the week starts on the locale's first day unless `firstDayOfWeek` says otherwise.

The layout functions behind the views — `normalizeEvents`, `layoutDayEvents`, `layoutRow`, `layoutMonth`, `layoutTimeGrid`, `layoutTimelineRow`, `groupEventsByResource`, `countEventsByDay`, `buildAgendaSections`, `splitEventByDay`, `snapToSlot` and friends — are exported for building custom views on the same model.

## Installation

```bash
npm install @plocks/ui @plocks/schedule
```

## Usage

Render inside the `PlocksProvider` from `@plocks/ui`:

```tsx
import { Schedule, type ScheduleEvent } from '@plocks/schedule';

const events: ScheduleEvent[] = [
  { id: 1, title: 'Design review', start: '2026-03-03T14:00', end: '2026-03-03T15:00' },
  { id: 2, title: 'Offsite', start: '2026-03-05', end: '2026-03-06', allDay: true, color: 'success' },
];

<Schedule events={events} onEventPress={(event) => open(event.id)} h={600} />
```

The day and week views scroll inside themselves once they have a height (`h`, `mah`, or a flex parent); without one they grow to their full length.

See the [@plocks/schedule documentation](https://plocks.dev/extensions/schedule) for installation, examples, and API reference.

## License

[MIT](https://github.com/platform-blocks/plocks/blob/main/LICENSE) © [Josh Stovall](https://github.com/joshstovall)
