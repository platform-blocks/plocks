import { dayKey, startOfDay, addDays } from './dates';
import { isAllDayLike, splitEventByDay } from './events';
import type { DaySegment, NormalizedEvent, PositionedSegment } from './types';

export interface DayLayoutOptions {
  /**
   * Shortest span (minutes) an event is treated as occupying, so a 5-minute
   * event still collides with whatever would be drawn over its minimum height.
   * @default 0
   */
  minDuration?: number;
}

/**
 * Lay out the segments of one day in side-by-side columns (interval partitioning).
 *
 * Segments are sorted by start. Each group of transitively overlapping segments
 * is laid out on its own: a segment takes the first column whose last segment
 * has ended, the group's column count is the most columns in use at once, and a
 * segment widens into the free columns on its right.
 */
export function layoutDaySegments<TData = unknown>(
  segments: ReadonlyArray<DaySegment<TData>>,
  options: DayLayoutOptions = {}
): PositionedSegment<TData>[] {
  const minDuration = Math.max(0, options.minDuration ?? 0);
  const endOf = (segment: DaySegment<TData>) => Math.max(segment.endMinutes, segment.startMinutes + minDuration);
  const sorted = [...segments].sort(
    (a, b) => a.startMinutes - b.startMinutes || endOf(b) - endOf(a) || a.event.title.localeCompare(b.event.title)
  );

  const result: PositionedSegment<TData>[] = [];
  let group: { segment: DaySegment<TData>; column: number }[] = [];
  let columnEnds: number[] = [];
  let groupEnd = -Infinity;

  const flush = () => {
    const columns = columnEnds.length;
    for (const item of group) {
      const start = item.segment.startMinutes;
      const end = endOf(item.segment);
      let columnSpan = 1;
      for (let column = item.column + 1; column < columns; column += 1) {
        const blocked = group.some(
          (other) => other.column === column && other.segment.startMinutes < end && endOf(other.segment) > start
        );
        if (blocked) break;
        columnSpan += 1;
      }
      result.push({
        ...item.segment,
        column: item.column,
        columns,
        columnSpan,
        left: item.column / columns,
        width: columnSpan / columns,
      });
    }
    group = [];
    columnEnds = [];
    groupEnd = -Infinity;
  };

  for (const segment of sorted) {
    if (group.length > 0 && segment.startMinutes >= groupEnd) flush();
    let column = columnEnds.findIndex((end) => end <= segment.startMinutes);
    if (column === -1) {
      column = columnEnds.length;
      columnEnds.push(endOf(segment));
    } else {
      columnEnds[column] = endOf(segment);
    }
    group.push({ segment, column });
    groupEnd = Math.max(groupEnd, endOf(segment));
  }
  if (group.length > 0) flush();
  return result;
}

/**
 * The timed segments of `events` that fall on `day`, laid out in columns.
 * All-day events (and timed events of 24 hours or more) are left out: they
 * belong to the all-day row.
 */
export function layoutDayEvents<TData = unknown>(
  events: ReadonlyArray<NormalizedEvent<TData>>,
  day: Date,
  options: DayLayoutOptions = {}
): PositionedSegment<TData>[] {
  const dayStart = startOfDay(day);
  const dayEnd = addDays(dayStart, 1);
  const key = dayKey(dayStart);
  const segments: DaySegment<TData>[] = [];
  for (const event of events) {
    if (isAllDayLike(event)) continue;
    for (const segment of splitEventByDay(event, dayStart, dayEnd)) {
      if (dayKey(segment.date) === key) segments.push(segment);
    }
  }
  return layoutDaySegments(segments, options);
}
