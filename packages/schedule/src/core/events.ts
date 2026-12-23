import { addDays, diffInDays, minutesOfDay, MINUTES_PER_DAY, startOfDay, startOfWeek, toDate } from './dates';
import type { DaySegment, NormalizedEvent, ScheduleEvent } from './types';

/** A timed event at least this long is shown with the all-day events of a time grid. */
const ALL_DAY_LIKE_MS = 24 * 60 * 60 * 1000;

/**
 * Parse an event's dates. Returns `null` when `start` is not a valid date.
 *
 * - a missing / invalid `end`, or one before `start`, becomes `start`;
 * - an `allDay` event runs from the midnight of `start` to the midnight after
 *   its `end` day, so `end` is exclusive for every event.
 */
export function normalizeEvent<TData = unknown>(event: ScheduleEvent<TData>): NormalizedEvent<TData> | null {
  const start = toDate(event.start);
  if (!start) return null;
  let end = toDate(event.end) ?? new Date(start);
  if (end.getTime() < start.getTime()) end = new Date(start);
  const allDay = !!event.allDay;
  return {
    id: event.id,
    title: event.title,
    start: allDay ? startOfDay(start) : start,
    end: allDay ? addDays(startOfDay(end), 1) : end,
    allDay,
    color: event.color,
    resourceId: event.resourceId,
    resourceIds: event.resourceIds,
    data: event.data,
    source: event,
  };
}

/** Display order: earlier start first, then the longer event, then all-day, then title. */
export const compareEvents = (a: NormalizedEvent<unknown>, b: NormalizedEvent<unknown>): number =>
  a.start.getTime() - b.start.getTime() ||
  b.end.getTime() - a.end.getTime() ||
  Number(b.allDay) - Number(a.allDay) ||
  a.title.localeCompare(b.title);

/** Normalize and sort events; events without a valid start are dropped. */
export function normalizeEvents<TData = unknown>(
  events: ReadonlyArray<ScheduleEvent<TData>> | null | undefined
): NormalizedEvent<TData>[] {
  if (!events || events.length === 0) return [];
  const result: NormalizedEvent<TData>[] = [];
  for (const event of events) {
    const normalized = normalizeEvent(event);
    if (normalized) result.push(normalized);
  }
  return result.sort(compareEvents);
}

/** The midnight after the last day an event touches (a timed event ending at 00:00 does not touch that day). */
export const lastDayOf = (event: NormalizedEvent<unknown>): Date => {
  const end = event.end.getTime();
  if (end <= event.start.getTime()) return startOfDay(event.start);
  return startOfDay(new Date(end - 1));
};

/** Whether the event touches more than one calendar day. */
export const isMultiDay = (event: NormalizedEvent<unknown>): boolean =>
  diffInDays(event.start, lastDayOf(event)) > 0;

/** All-day events, and timed ones of 24 hours or more: shown in the all-day row of a time grid. */
export const isAllDayLike = (event: NormalizedEvent<unknown>): boolean =>
  event.allDay || event.end.getTime() - event.start.getTime() >= ALL_DAY_LIKE_MS;

/** Whether the event occupies any part of `[rangeStart, rangeEnd)`. Zero-length events count at their start. */
export const eventIntersects = (event: NormalizedEvent<unknown>, rangeStart: Date, rangeEnd: Date): boolean => {
  const start = event.start.getTime();
  const end = event.end.getTime();
  if (end === start) return start >= rangeStart.getTime() && start < rangeEnd.getTime();
  return start < rangeEnd.getTime() && end > rangeStart.getTime();
};

/** Events touching the calendar day of `day`, in display order (input must be sorted). */
export function getEventsForDay<TData = unknown>(
  events: ReadonlyArray<NormalizedEvent<TData>>,
  day: Date
): NormalizedEvent<TData>[] {
  const dayStart = startOfDay(day);
  const dayEnd = addDays(dayStart, 1);
  return events.filter((event) => eventIntersects(event, dayStart, dayEnd));
}

/**
 * One segment per calendar day the event touches, clipped to `[rangeStart, rangeEnd)`
 * (day granularity) when given.
 */
export function splitEventByDay<TData = unknown>(
  event: NormalizedEvent<TData>,
  rangeStart?: Date,
  rangeEnd?: Date
): DaySegment<TData>[] {
  const firstDay = startOfDay(event.start);
  const lastDay = lastDayOf(event);
  let cursor = rangeStart && startOfDay(rangeStart) > firstDay ? startOfDay(rangeStart) : firstDay;
  const rangeLast = rangeEnd ? startOfDay(new Date(rangeEnd.getTime() - 1)) : null;
  const stop = rangeLast && rangeLast < lastDay ? rangeLast : lastDay;
  const segments: DaySegment<TData>[] = [];
  while (cursor.getTime() <= stop.getTime()) {
    const next = addDays(cursor, 1);
    const startsBefore = event.start.getTime() < cursor.getTime();
    const continuesAfter = event.end.getTime() > next.getTime();
    const start = startsBefore ? cursor : event.start;
    const end = continuesAfter ? next : event.end;
    segments.push({
      event,
      date: cursor,
      start,
      end,
      startMinutes: startsBefore ? 0 : minutesOfDay(event.start),
      endMinutes: continuesAfter || end.getTime() === next.getTime() ? MINUTES_PER_DAY : minutesOfDay(event.end),
      startsBefore,
      continuesAfter,
    });
    cursor = next;
  }
  return segments;
}

/** The part of an event that falls in one week. */
export interface WeekSegment<TData = unknown> {
  event: NormalizedEvent<TData>;
  /** Midnight of the first day of the week. */
  weekStart: Date;
  /** Offset of the segment's first day from `weekStart`, `0`–`6`. */
  startIndex: number;
  /** Days covered within the week, `1`–`7`. */
  span: number;
  /** The event began in an earlier week. */
  startsBefore: boolean;
  /** The event continues in a later week. */
  continuesAfter: boolean;
}

/** One segment per week the event touches. */
export function splitEventByWeek<TData = unknown>(
  event: NormalizedEvent<TData>,
  firstDayOfWeek: number = 0
): WeekSegment<TData>[] {
  const firstDay = startOfDay(event.start);
  const lastDay = lastDayOf(event);
  const segments: WeekSegment<TData>[] = [];
  let weekStart = startOfWeek(firstDay, firstDayOfWeek);
  while (weekStart.getTime() <= lastDay.getTime()) {
    const weekEnd = addDays(weekStart, 6);
    const startsBefore = firstDay.getTime() < weekStart.getTime();
    const continuesAfter = lastDay.getTime() > weekEnd.getTime();
    const from = startsBefore ? weekStart : firstDay;
    const to = continuesAfter ? weekEnd : lastDay;
    segments.push({
      event,
      weekStart,
      startIndex: diffInDays(weekStart, from),
      span: diffInDays(from, to) + 1,
      startsBefore,
      continuesAfter,
    });
    weekStart = addDays(weekStart, 7);
  }
  return segments;
}
