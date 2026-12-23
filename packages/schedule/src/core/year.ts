import { addDays, dayKey, getMonthWeeks, startOfDay, type WeekOptions } from './dates';
import { lastDayOf } from './events';
import type { NormalizedEvent } from './types';

/**
 * How many events touch each calendar day of `[rangeStart, rangeEnd)`, keyed by
 * `dayKey`. One pass over the events; a multi-day event counts on every day it
 * touches. Days without events are absent from the map.
 */
export function countEventsByDay(
  events: ReadonlyArray<NormalizedEvent<unknown>>,
  rangeStart: Date,
  rangeEnd: Date
): Map<string, number> {
  const counts = new Map<string, number>();
  const first = startOfDay(rangeStart).getTime();
  const end = rangeEnd.getTime();
  for (const event of events) {
    if (event.start.getTime() >= end) continue;
    const lastDay = lastDayOf(event).getTime();
    if (lastDay < first) continue;
    let cursor = startOfDay(event.start);
    if (cursor.getTime() < first) cursor = new Date(first);
    while (cursor.getTime() <= lastDay && cursor.getTime() < end) {
      const key = dayKey(cursor);
      counts.set(key, (counts.get(key) ?? 0) + 1);
      cursor = addDays(cursor, 1);
    }
  }
  return counts;
}

/** The first day and the exclusive end of the year of `date`. */
export const getYearRange = (date: Date): { start: Date; end: Date } => ({
  start: new Date(date.getFullYear(), 0, 1),
  end: new Date(date.getFullYear() + 1, 0, 1),
});

/** One month of a year view. */
export interface YearMonth {
  /** The first day of the month. */
  month: Date;
  /**
   * Its week rows. A row holds only the days of this month (in display order),
   * so every day of the year appears exactly once across the twelve months.
   */
  weeks: Date[][];
  /** Per row: how many day columns are empty before its first day. */
  offsets: number[];
}

/** The twelve months of `year`, each with its week rows. */
export function getYearMonths(year: number, options: WeekOptions = {}): YearMonth[] {
  const months: YearMonth[] = [];
  for (let index = 0; index < 12; index += 1) {
    const month = new Date(year, index, 1);
    const weeks: Date[][] = [];
    const offsets: number[] = [];
    for (const week of getMonthWeeks(month, options)) {
      const days = week.filter((day) => day.getMonth() === index && day.getFullYear() === year);
      if (days.length === 0) continue;
      weeks.push(days);
      offsets.push(week.indexOf(days[0]));
    }
    months.push({ month, weeks, offsets });
  }
  return months;
}

export interface YearColumnsOptions {
  /** Narrowest a month gets, in px. @default 220 */
  monthMinWidth?: number;
  /** Gap between months, in px. @default 16 */
  gap?: number;
  /** Most columns used. @default 4 */
  maxColumns?: number;
}

/**
 * Columns of months that fit in `width`: 4, 3, 2 or 1 — the counts that divide
 * twelve months into full rows. An unmeasured width (`0`) gives one column.
 */
export function getYearColumns(width: number, options: YearColumnsOptions = {}): 1 | 2 | 3 | 4 {
  const { monthMinWidth = 220, gap = 16, maxColumns = 4 } = options;
  for (const columns of [4, 3, 2] as const) {
    if (columns > maxColumns) continue;
    if (width >= columns * monthMinWidth + (columns - 1) * gap) return columns;
  }
  return 1;
}
