import { DEFAULT_WEEKEND_DAYS, dayKey, isSameDay, minutesOfDay, MINUTES_PER_DAY, parseTime, startOfDay } from './dates';
import { layoutDaySegments } from './dayLayout';
import { isAllDayLike, splitEventByDay } from './events';
import { layoutRow } from './rowLayout';
import type { BusinessHours, DaySegment, NormalizedEvent, PositionedSegment, RowLayout, RowSegment } from './types';

export interface TimeGridLayoutOptions {
  /** First minute shown. @default 0 */
  minTime?: number;
  /** Last minute shown. @default 1440 */
  maxTime?: number;
  /** Shortest span (minutes) an event is drawn with; see `layoutDaySegments`. @default 0 */
  minDuration?: number;
}

export interface TimeGridLayout<TData = unknown> {
  /** Per day: its timed segments in columns, clipped to the shown hours. */
  columns: PositionedSegment<TData>[][];
  /** All-day events (and timed ones of 24 hours or more) in lanes across the days. */
  allDay: RowLayout<TData>;
}

/**
 * Lay out a day or week time grid: timed events are split per day, clipped to
 * `minTime`–`maxTime` and partitioned into columns; all-day events go to the
 * all-day row. Input events must be in display order (see `normalizeEvents`).
 */
export function layoutTimeGrid<TData = unknown>(
  events: ReadonlyArray<NormalizedEvent<TData>>,
  days: ReadonlyArray<Date>,
  options: TimeGridLayoutOptions = {}
): TimeGridLayout<TData> {
  const minTime = options.minTime ?? 0;
  const maxTime = options.maxTime ?? MINUTES_PER_DAY;
  const indexByDay = new Map<string, number>();
  days.forEach((day, index) => indexByDay.set(dayKey(day), index));
  const buckets: DaySegment<TData>[][] = days.map(() => []);
  const allDayEvents: NormalizedEvent<TData>[] = [];

  if (days.length > 0) {
    const rangeStart = startOfDay(days[0]);
    const rangeEnd = new Date(startOfDay(days[days.length - 1]));
    rangeEnd.setDate(rangeEnd.getDate() + 1);
    for (const event of events) {
      if (event.end.getTime() < rangeStart.getTime() || event.start.getTime() >= rangeEnd.getTime()) continue;
      if (isAllDayLike(event)) {
        allDayEvents.push(event);
        continue;
      }
      for (const segment of splitEventByDay(event, rangeStart, rangeEnd)) {
        const index = indexByDay.get(dayKey(segment.date));
        if (index === undefined) continue;
        // Zero-length events are kept when they sit inside the shown hours.
        const visible =
          segment.endMinutes === segment.startMinutes
            ? segment.startMinutes >= minTime && segment.startMinutes < maxTime
            : segment.startMinutes < maxTime && segment.endMinutes > minTime;
        if (!visible) continue;
        buckets[index].push({
          ...segment,
          startMinutes: Math.max(segment.startMinutes, minTime),
          endMinutes: Math.min(segment.endMinutes, maxTime),
        });
      }
    }
  }

  return {
    columns: buckets.map((segments) => layoutDaySegments(segments, { minDuration: options.minDuration })),
    allDay: layoutRow(allDayEvents, days),
  };
}

export interface ResourceTimeGridLayout<TData = unknown> {
  /** Per resource: its timed segments of the day in columns, clipped to the shown hours. */
  columns: PositionedSegment<TData>[][];
  /** All-day events in lanes; `startIndex` is the resource's index and `span` is `1`. */
  allDay: RowSegment<TData>[];
  /** Lanes of the tallest resource's all-day events. */
  laneCount: number;
}

/**
 * Lay out one day with a time-grid column per resource. `groups[i]` holds the
 * events of resource `i` (see `groupEventsByResource`), in display order.
 */
export function layoutResourceTimeGrid<TData = unknown>(
  groups: ReadonlyArray<ReadonlyArray<NormalizedEvent<TData>>>,
  day: Date,
  options: TimeGridLayoutOptions = {}
): ResourceTimeGridLayout<TData> {
  const columns: PositionedSegment<TData>[][] = [];
  const allDay: RowSegment<TData>[] = [];
  let laneCount = 0;
  const days = [day];
  groups.forEach((events, index) => {
    const layout = layoutTimeGrid(events, days, options);
    columns.push(layout.columns[0] ?? []);
    for (const segment of layout.allDay.segments) allDay.push({ ...segment, startIndex: index, span: 1 });
    laneCount = Math.max(laneCount, layout.allDay.laneCount);
  });
  return { columns, allDay, laneCount };
}

/**
 * The business-hour spans of `day` as `[start, end]` minutes, merged and
 * sorted. A span without `daysOfWeek` applies to every non-weekend day.
 */
export function getBusinessSpans(
  businessHours: BusinessHours | ReadonlyArray<BusinessHours> | null | undefined,
  day: Date,
  weekendDays: readonly number[] = DEFAULT_WEEKEND_DAYS
): [number, number][] {
  if (!businessHours) return [];
  const list = Array.isArray(businessHours) ? (businessHours as ReadonlyArray<BusinessHours>) : [businessHours as BusinessHours];
  const weekday = day.getDay();
  const spans: [number, number][] = [];
  for (const hours of list) {
    const applies = hours.daysOfWeek ? hours.daysOfWeek.includes(weekday) : !weekendDays.includes(weekday);
    if (!applies) continue;
    const start = parseTime(hours.start, 0);
    const end = parseTime(hours.end, MINUTES_PER_DAY);
    if (end > start) spans.push([start, end]);
  }
  spans.sort((a, b) => a[0] - b[0]);
  const merged: [number, number][] = [];
  for (const span of spans) {
    const last = merged[merged.length - 1];
    if (last && span[0] <= last[1]) last[1] = Math.max(last[1], span[1]);
    else merged.push([span[0], span[1]]);
  }
  return merged;
}

/**
 * The closed spans of `day` between `minTime` and `maxTime` — what a time grid
 * shades. Empty when no business hours are configured.
 */
export function getClosedSpans(
  businessHours: BusinessHours | ReadonlyArray<BusinessHours> | null | undefined,
  day: Date,
  minTime: number,
  maxTime: number,
  weekendDays: readonly number[] = DEFAULT_WEEKEND_DAYS
): [number, number][] {
  if (!businessHours) return [];
  const open = getBusinessSpans(businessHours, day, weekendDays);
  const closed: [number, number][] = [];
  let cursor = minTime;
  for (const [start, end] of open) {
    if (start > cursor) closed.push([cursor, Math.min(start, maxTime)]);
    cursor = Math.max(cursor, end);
    if (cursor >= maxTime) break;
  }
  if (cursor < maxTime) closed.push([cursor, maxTime]);
  return closed.filter(([start, end]) => end > start);
}

/** Vertical offset (px) of `minutes` in a grid starting at `minTime`. */
export const minutesToOffset = (minutes: number, minTime: number, slotDuration: number, slotHeight: number): number =>
  ((minutes - minTime) / slotDuration) * slotHeight;

export interface InitialScrollOptions {
  now: Date;
  days: ReadonlyArray<Date>;
  minTime: number;
  maxTime: number;
  slotDuration: number;
  slotHeight: number;
  /** Scroll to the current time when today is shown. */
  scrollToCurrentTime: boolean;
  /** Time to open at otherwise (minutes). */
  initialScrollTime?: number;
  /** Fallback: the opening time of the first shown day. */
  businessHours?: BusinessHours | ReadonlyArray<BusinessHours> | null;
  weekendDays?: readonly number[];
}

/**
 * Where a time grid opens: an hour above the current time when today is shown,
 * else `initialScrollTime`, else the start of business hours, else the top.
 */
export function getInitialScrollOffset(options: InitialScrollOptions): number {
  const { now, days, minTime, maxTime, slotDuration, slotHeight } = options;
  let target: number | undefined;
  if (options.scrollToCurrentTime && days.some((day) => isSameDay(day, now))) {
    target = minutesOfDay(now) - 60;
  } else if (options.initialScrollTime !== undefined) {
    target = options.initialScrollTime;
  } else if (options.businessHours && days.length > 0) {
    for (const day of days) {
      const spans = getBusinessSpans(options.businessHours, day, options.weekendDays);
      if (spans.length > 0) {
        target = spans[0][0] - 30;
        break;
      }
    }
  }
  if (target === undefined) return 0;
  const clamped = Math.min(Math.max(target, minTime), maxTime);
  return Math.max(0, Math.round(minutesToOffset(clamped, minTime, slotDuration, slotHeight)));
}
