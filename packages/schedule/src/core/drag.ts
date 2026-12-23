import { addDays, addMinutes, diffInDays, snapMinutes } from './dates';
import type { NormalizedEvent } from './types';

export interface EventTimes {
  start: Date;
  end: Date;
}

/**
 * The times of `event` moved by `dayDelta` calendar days and `minuteDelta`
 * minutes; its duration is kept. Day moves keep the wall-clock time across
 * daylight-saving changes.
 */
export function moveEvent(event: NormalizedEvent<unknown>, dayDelta: number, minuteDelta: number): EventTimes {
  const duration = event.end.getTime() - event.start.getTime();
  const start = addMinutes(addDays(event.start, dayDelta), minuteDelta);
  return { start, end: new Date(start.getTime() + duration) };
}

/**
 * The times of `event` with its end moved by `minuteDelta` minutes, never
 * shorter than `minDuration` minutes.
 */
export function resizeEvent(event: NormalizedEvent<unknown>, minuteDelta: number, minDuration: number): EventTimes {
  const earliest = addMinutes(event.start, Math.max(1, minDuration));
  const end = addMinutes(event.end, minuteDelta);
  return { start: new Date(event.start), end: end.getTime() < earliest.getTime() ? earliest : end };
}

/**
 * A pointer travel in px as a slot-snapped minute delta, clamped so that
 * `[startMinutes, endMinutes]` stays between `minTime` and `maxTime`.
 */
export function dragToMinuteDelta(
  distance: number,
  slotHeight: number,
  slotDuration: number,
  bounds: { startMinutes: number; endMinutes: number; minTime: number; maxTime: number }
): number {
  const raw = snapMinutes((distance / slotHeight) * slotDuration, slotDuration);
  const lowest = bounds.minTime - bounds.startMinutes;
  const highest = bounds.maxTime - bounds.endMinutes;
  if (lowest > highest) return 0;
  return Math.min(highest, Math.max(lowest, raw));
}

/** A horizontal travel in px as a number of day columns, clamped to the shown days. */
export function dragToColumnDelta(distance: number, columnWidth: number, columnIndex: number, columnCount: number): number {
  if (!(columnWidth > 0)) return 0;
  const raw = Math.round(distance / columnWidth);
  return Math.min(columnCount - 1 - columnIndex, Math.max(-columnIndex, raw));
}

/** Calendar days between two shown day columns (hidden weekend days count). */
export const columnDayDelta = (days: ReadonlyArray<Date>, fromIndex: number, toIndex: number): number =>
  days[fromIndex] && days[toIndex] ? diffInDays(days[fromIndex], days[toIndex]) : 0;
