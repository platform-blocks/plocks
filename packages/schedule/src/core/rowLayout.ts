import { addDays, startOfDay } from './dates';
import { eventIntersects } from './events';
import type { NormalizedEvent, RowLayout, RowSegment } from './types';

export interface RowLayoutOptions {
  /** Lanes shown per row; events in further lanes count as overflow ("+N more"). @default Infinity */
  maxLanes?: number;
}

/**
 * Take the first lane that is free from `from` and mark it busy until `until`.
 * `laneFreeFrom[lane]` is the position that lane is free from; it is updated
 * in place. Items must be offered in start order. Shared by the day-column
 * rows (`layoutRow`) and the time-based rows of the resource timeline.
 */
export function takeLane(laneFreeFrom: number[], from: number, until: number): number {
  let lane = laneFreeFrom.findIndex((freeFrom) => freeFrom <= from);
  if (lane === -1) lane = laneFreeFrom.length;
  laneFreeFrom[lane] = until;
  return lane;
}

/**
 * Place events in the lanes of one row of days — a week of a month grid, or
 * the all-day row of a time grid.
 *
 * `days` are the visible day columns in display order; they need not be
 * consecutive (weekend days may be hidden). An event covers a contiguous run
 * of columns and takes the first lane that is free across that run. Input
 * events must be in display order (see `normalizeEvents`).
 */
export function layoutRow<TData = unknown>(
  events: ReadonlyArray<NormalizedEvent<TData>>,
  days: ReadonlyArray<Date>,
  options: RowLayoutOptions = {}
): RowLayout<TData> {
  const maxLanes = options.maxLanes ?? Infinity;
  const dayStarts = days.map((day) => startOfDay(day));
  const dayEnds = dayStarts.map((day) => addDays(day, 1));
  const dayEvents: NormalizedEvent<TData>[][] = days.map(() => []);
  const overflow = days.map(() => 0);
  const segments: RowSegment<TData>[] = [];
  /** laneEnds[lane] = index of the first column that lane is free from. */
  const laneFreeFrom: number[] = [];
  let laneCount = 0;

  if (days.length === 0) return { days: [], segments, laneCount, dayEvents, overflow };
  const rowStart = dayStarts[0];
  const rowEnd = dayEnds[dayEnds.length - 1];

  for (const event of events) {
    if (!eventIntersects(event, rowStart, rowEnd)) continue;
    let first = -1;
    let last = -1;
    for (let index = 0; index < dayStarts.length; index += 1) {
      if (eventIntersects(event, dayStarts[index], dayEnds[index])) {
        if (first === -1) first = index;
        last = index;
      }
    }
    // The event only touches hidden days of this row.
    if (first === -1) continue;

    const lane = takeLane(laneFreeFrom, first, last + 1);

    for (let index = first; index <= last; index += 1) dayEvents[index].push(event);

    if (lane >= maxLanes) {
      for (let index = first; index <= last; index += 1) overflow[index] += 1;
      continue;
    }
    laneCount = Math.max(laneCount, lane + 1);
    segments.push({
      event,
      startIndex: first,
      span: last - first + 1,
      lane,
      startsBefore: event.start.getTime() < dayStarts[first].getTime(),
      continuesAfter: event.end.getTime() > dayEnds[last].getTime(),
    });
  }

  return { days: dayStarts, segments, laneCount, dayEvents, overflow };
}

/** `layoutRow` for every week of a month grid. */
export function layoutMonth<TData = unknown>(
  events: ReadonlyArray<NormalizedEvent<TData>>,
  weeks: ReadonlyArray<ReadonlyArray<Date>>,
  options: RowLayoutOptions = {}
): RowLayout<TData>[] {
  return weeks.map((week) => layoutRow(events, week, options));
}
