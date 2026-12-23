import type { ReactNode } from 'react';
import type { ColorProp } from '@plocks/ui';

/** A point in time as a `Date`, an ISO / `Date`-parsable string, or epoch milliseconds. */
export type DateInput = Date | string | number;

/** A time of day: minutes from midnight (`510`) or `'HH:mm'` (`'08:30'`). `'24:00'` / `1440` is the end of the day. */
export type TimeInput = number | string;

/** Day of the week, `0` (Sunday) to `6` (Saturday). */
export type DayOfWeek = 0 | 1 | 2 | 3 | 4 | 5 | 6;

/** An event shown on the schedule. */
export interface ScheduleEvent<TData = unknown> {
  /** Unique identifier. */
  id: string | number;
  /** Event title. */
  title: string;
  /** When the event starts. */
  start: DateInput;
  /** When the event ends. For an `allDay` event this is its last day (inclusive). */
  end: DateInput;
  /** The event takes whole days; its times are ignored. */
  allDay?: boolean;
  /** Theme palette name (`'primary'`, `'success'`, `'primary.7'`) or any CSS color. */
  color?: ColorProp;
  /** Resource (room, person…) the event belongs to. */
  resourceId?: ResourceId;
  /** Resources the event belongs to, when there are several. Takes precedence over `resourceId`. */
  resourceIds?: ReadonlyArray<ResourceId>;
  /** Anything the application wants to carry along with the event. */
  data?: TData;
}

/** Identifier of a resource. */
export type ResourceId = string | number;

/** A resource of the resource views: a room, a person, a machine. */
export interface ScheduleResource<TData = unknown> {
  /** Unique identifier; events refer to it through `resourceId` / `resourceIds`. */
  id: ResourceId;
  /** Name shown in the resource's column or row header. */
  title: string;
  /** Theme palette name or any CSS color of the swatch beside the title. */
  color?: ColorProp;
  /** Anything the application wants to carry along with the resource. */
  data?: TData;
}

/** An event with its dates parsed. `end` is exclusive: an all-day event ends at the midnight after its last day. */
export interface NormalizedEvent<TData = unknown> {
  id: string | number;
  title: string;
  start: Date;
  /** Exclusive end. */
  end: Date;
  allDay: boolean;
  color?: ColorProp;
  resourceId?: ResourceId;
  resourceIds?: ReadonlyArray<ResourceId>;
  data?: TData;
  /** The event object this was normalized from — the one handed back to callbacks. */
  source: ScheduleEvent<TData>;
}

/** The part of an event that falls on one day. */
export interface DaySegment<TData = unknown> {
  event: NormalizedEvent<TData>;
  /** Midnight of the day. */
  date: Date;
  /** Segment start within the day. */
  start: Date;
  /** Segment end (exclusive), at most the following midnight. */
  end: Date;
  /** Minutes from midnight at which the segment starts. */
  startMinutes: number;
  /** Minutes from midnight at which the segment ends (up to 1440). */
  endMinutes: number;
  /** The event began on an earlier day. */
  startsBefore: boolean;
  /** The event continues on a later day. */
  continuesAfter: boolean;
}

/** The part of an event that falls in one row of days (a week of a month grid, or the all-day row). */
export interface RowSegment<TData = unknown> {
  event: NormalizedEvent<TData>;
  /** Index of the first day column the segment covers. */
  startIndex: number;
  /** Number of day columns covered. */
  span: number;
  /** Row (lane) inside the week, `0` at the top. */
  lane: number;
  /** The event began before the first covered column. */
  startsBefore: boolean;
  /** The event continues past the last covered column. */
  continuesAfter: boolean;
}

/** One row of days laid out: segments in lanes, plus what did not fit. */
export interface RowLayout<TData = unknown> {
  /** The days of the row, in display order. */
  days: Date[];
  /** Segments that fit within `maxLanes`. */
  segments: RowSegment<TData>[];
  /** Number of lanes used by `segments`. */
  laneCount: number;
  /** Every event of each day (visible or not), in display order. */
  dayEvents: NormalizedEvent<TData>[][];
  /** Per day: how many of its events are hidden ("+N more"). */
  overflow: number[];
}

/** An event segment positioned in a day column of a time grid. */
export interface PositionedSegment<TData = unknown> extends DaySegment<TData> {
  /** Column index inside its group of overlapping events. */
  column: number;
  /** Number of columns in that group. */
  columns: number;
  /** Columns this segment spans (it widens into free columns on its right). */
  columnSpan: number;
  /** Left edge as a fraction of the day width, `0`–`1`. */
  left: number;
  /** Width as a fraction of the day width, `0`–`1`. */
  width: number;
}

/** The views `Schedule` can show. */
export type ScheduleViewType = 'day' | 'week' | 'month' | 'year' | 'agenda' | 'resource-day' | 'resource-timeline';

/** A span of business hours; shaded differently from the rest of a time grid. */
export interface BusinessHours {
  /** Opening time. */
  start: TimeInput;
  /** Closing time. */
  end: TimeInput;
  /** Days the span applies to (`0` Sunday – `6` Saturday). @default every non-weekend day */
  daysOfWeek?: number[];
}

/** A slot of a time grid handed to `onSlotPress`. */
export interface ScheduleSlot {
  /** Slot start. */
  start: Date;
  /** Slot end. */
  end: Date;
  /** Midnight of the slot's day. */
  date: Date;
  /**
   * Resource views only: the resource of the pressed slot, `null` for the
   * unassigned column / row.
   */
  resourceId?: ResourceId | null;
}

/** Where an event is being rendered; passed to `renderEvent`. */
export interface RenderEventContext {
  /** The view rendering the event. */
  view: 'month' | 'mobile-month' | 'agenda' | 'day' | 'week' | 'overflow' | 'resource-day' | 'resource-timeline';
  /** Resolved fill color of the event. */
  backgroundColor: string;
  /** Text color that is readable on `backgroundColor`. */
  textColor: string;
  /** The event is an all-day event. */
  allDay: boolean;
  /** The event began before the part being rendered. */
  startsBefore: boolean;
  /** The event continues after the part being rendered. */
  continuesAfter: boolean;
  /** The localized time range, e.g. `2:00 to 3:00 PM`, or the all-day label. */
  timeLabel: string;
}

/** Custom event content. The pressable wrapper and its accessibility label stay in place. */
export type RenderEvent<TData = unknown> = (event: ScheduleEvent<TData>, context: RenderEventContext) => ReactNode;
