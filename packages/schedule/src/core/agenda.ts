import { addDays, dayKey, isWeekend, startOfDay, DEFAULT_WEEKEND_DAYS } from './dates';
import { splitEventByDay } from './events';
import type { DaySegment, NormalizedEvent } from './types';

/** One day of an agenda. */
export interface AgendaSection<TData = unknown> {
  /** Stable key of the day (`2026-03-03`). */
  key: string;
  /** Midnight of the day. */
  date: Date;
  /** The day's event segments: all-day first, then by start time. */
  data: DaySegment<TData>[];
}

export interface AgendaOptions {
  /** Leave out days without events. @default true */
  hideEmptyDays?: boolean;
  /** Include weekend days. @default true */
  withWeekendDays?: boolean;
  /** Which days are the weekend. @default [0, 6] */
  weekendDays?: readonly number[];
}

/**
 * Group events by day over `numberOfDays` days from `start`. A multi-day event
 * appears under each day it touches. Input events must be in display order.
 */
export function buildAgendaSections<TData = unknown>(
  events: ReadonlyArray<NormalizedEvent<TData>>,
  start: Date,
  numberOfDays: number,
  options: AgendaOptions = {}
): AgendaSection<TData>[] {
  const { hideEmptyDays = true, withWeekendDays = true, weekendDays = DEFAULT_WEEKEND_DAYS } = options;
  const rangeStart = startOfDay(start);
  const count = Math.max(0, Math.floor(numberOfDays));
  const rangeEnd = addDays(rangeStart, count);
  const buckets = new Map<string, DaySegment<TData>[]>();

  for (const event of events) {
    if (event.end.getTime() < rangeStart.getTime() || event.start.getTime() >= rangeEnd.getTime()) continue;
    for (const segment of splitEventByDay(event, rangeStart, rangeEnd)) {
      const key = dayKey(segment.date);
      const bucket = buckets.get(key);
      if (bucket) bucket.push(segment);
      else buckets.set(key, [segment]);
    }
  }

  const sections: AgendaSection<TData>[] = [];
  for (let index = 0; index < count; index += 1) {
    const date = addDays(rangeStart, index);
    if (!withWeekendDays && isWeekend(date, weekendDays)) continue;
    const key = dayKey(date);
    const data = buckets.get(key) ?? [];
    if (data.length === 0 && hideEmptyDays) continue;
    // Whole-day slices first, then by time; the sort is stable for equal starts.
    data.sort(
      (a, b) =>
        Number(b.event.allDay || (b.startsBefore && b.continuesAfter)) -
          Number(a.event.allDay || (a.startsBefore && a.continuesAfter)) || a.startMinutes - b.startMinutes
    );
    sections.push({ key, date, data });
  }
  return sections;
}
