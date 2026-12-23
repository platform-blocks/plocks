import { dateAtMinutes, MINUTES_PER_DAY, minutesOfDay, startOfDay, addDays } from './dates';
import { takeLane } from './rowLayout';
import type { NormalizedEvent } from './types';

/**
 * The horizontal axis of a resource timeline: the shown hours of each day laid
 * end to end. Positions on it are **axis minutes** — shown minutes since the
 * start of the first day — so hidden hours and hidden days take no room.
 */
export interface TimelineAxis {
  /** Midnights of the shown days, in order. */
  days: ReadonlyArray<Date>;
  /** First minute of a day that is shown. */
  minTime: number;
  /** Last minute of a day that is shown. */
  maxTime: number;
  /** Shown minutes per day. */
  span: number;
  /** Axis minutes in total. */
  length: number;
  /** Minutes per slot. */
  slotDuration: number;
  /** Width of a slot in px. */
  slotWidth: number;
  /** Slots per day. */
  slotsPerDay: number;
  /** Width of a day in px. */
  dayWidth: number;
  /** Width of the whole axis in px. */
  width: number;
}

export interface TimelineAxisOptions {
  days: ReadonlyArray<Date>;
  /** @default 0 */
  minTime?: number;
  /** @default 1440 */
  maxTime?: number;
  /** @default 60 */
  slotDuration?: number;
  /** @default 64 */
  slotWidth?: number;
}

export function createTimelineAxis(options: TimelineAxisOptions): TimelineAxis {
  const slotDuration = options.slotDuration && options.slotDuration > 0 ? options.slotDuration : 60;
  const slotWidth = options.slotWidth && options.slotWidth > 0 ? options.slotWidth : 64;
  const minTime = Math.min(MINUTES_PER_DAY - 1, Math.max(0, options.minTime ?? 0));
  const maxTime = Math.min(MINUTES_PER_DAY, Math.max(minTime + 1, options.maxTime ?? MINUTES_PER_DAY));
  const days = options.days.map((day) => startOfDay(day));
  const span = maxTime - minTime;
  const slotsPerDay = Math.ceil(span / slotDuration);
  const dayWidth = (span / slotDuration) * slotWidth;
  return {
    days,
    minTime,
    maxTime,
    span,
    length: span * days.length,
    slotDuration,
    slotWidth,
    slotsPerDay,
    dayWidth,
    width: dayWidth * days.length,
  };
}

/**
 * Where `date` falls on the axis, in axis minutes. A time in hidden hours, or
 * on a day that is not shown, lands on the next shown minute; before the first
 * day it is `0`, after the last one `axis.length`.
 */
export function dateToAxis(date: Date, axis: TimelineAxis): number {
  const time = date.getTime();
  for (let index = 0; index < axis.days.length; index += 1) {
    const dayStart = axis.days[index];
    if (time < dayStart.getTime()) return index * axis.span;
    if (time < addDays(dayStart, 1).getTime()) {
      const minutes = Math.min(axis.span, Math.max(0, minutesOfDay(date) - axis.minTime));
      return index * axis.span + minutes;
    }
  }
  return axis.length;
}

/** The date at `position` axis minutes. The end of a day reads as that day's `maxTime`, not the next day's `minTime`. */
export function axisToDate(position: number, axis: TimelineAxis, edge: 'start' | 'end' = 'start'): Date {
  const count = axis.days.length;
  if (count === 0) return new Date(NaN);
  const clamped = Math.min(axis.length, Math.max(0, position));
  let index = Math.floor(clamped / axis.span);
  if (index >= count || (edge === 'end' && index > 0 && clamped === index * axis.span)) index -= 1;
  return dateAtMinutes(axis.days[index], axis.minTime + clamped - index * axis.span);
}

/** Axis minutes as px from the start of the axis. */
export const axisToOffset = (position: number, axis: Pick<TimelineAxis, 'slotDuration' | 'slotWidth'>): number =>
  (position / axis.slotDuration) * axis.slotWidth;

/** An event bar of a timeline row. */
export interface TimelineSegment<TData = unknown> {
  event: NormalizedEvent<TData>;
  /** Start in axis minutes. */
  start: number;
  /** End in axis minutes (at least `start`). */
  end: number;
  /** Lane inside the row, `0` at the top. */
  lane: number;
  /** The event began before the bar does: earlier than the axis, or (a timed event) in hidden hours. */
  startsBefore: boolean;
  /** The event continues after the bar ends. */
  continuesAfter: boolean;
}

export interface TimelineRowLayout<TData = unknown> {
  segments: TimelineSegment<TData>[];
  /** Lanes used by the row; `0` when it is empty. */
  laneCount: number;
}

export interface TimelineRowOptions {
  /**
   * Shortest span (axis minutes) a bar is treated as occupying, so short events
   * do not overlap the minimum width they are drawn with. @default 0
   */
  minDuration?: number;
}

/**
 * Lay out the events of one resource as bars on the axis. Bars that overlap in
 * time stack in lanes: each takes the first lane free at its start. Events
 * outside the axis, or entirely within hidden hours, are left out. Input
 * events must be in display order (see `normalizeEvents`).
 */
export function layoutTimelineRow<TData = unknown>(
  events: ReadonlyArray<NormalizedEvent<TData>>,
  axis: TimelineAxis,
  options: TimelineRowOptions = {}
): TimelineRowLayout<TData> {
  const minDuration = Math.max(0, options.minDuration ?? 0);
  const segments: TimelineSegment<TData>[] = [];
  if (axis.days.length === 0) return { segments, laneCount: 0 };
  const axisStart = axis.days[0].getTime();
  const axisEnd = addDays(axis.days[axis.days.length - 1], 1).getTime();
  const items: Omit<TimelineSegment<TData>, 'lane'>[] = [];

  for (const event of events) {
    const eventStart = event.start.getTime();
    const eventEnd = event.end.getTime();
    const instant = eventEnd === eventStart;
    if (instant ? eventStart < axisStart || eventStart >= axisEnd : eventStart >= axisEnd || eventEnd <= axisStart) continue;
    const start = dateToAxis(event.start, axis);
    const end = dateToAxis(event.end, axis);
    if (instant) {
      // An instant is shown only when it sits inside the shown hours.
      const minutes = minutesOfDay(event.start);
      if (minutes < axis.minTime || minutes >= axis.maxTime) continue;
    } else if (end <= start) {
      continue;
    }
    let startsBefore: boolean;
    let continuesAfter: boolean;
    if (event.allDay) {
      // Whole days: hidden hours do not clip them, only days off the axis do.
      const firstDay = axis.days[Math.min(axis.days.length - 1, Math.floor(start / axis.span))];
      const lastDay = axis.days[Math.max(0, Math.ceil(end / axis.span) - 1)];
      startsBefore = eventStart < firstDay.getTime();
      continuesAfter = eventEnd > addDays(lastDay, 1).getTime();
    } else {
      startsBefore = axisToDate(start, axis).getTime() !== eventStart;
      continuesAfter = !instant && axisToDate(end, axis, 'end').getTime() !== eventEnd;
    }
    items.push({ event, start, end, startsBefore, continuesAfter });
  }

  // Hidden hours can reorder bars relative to the events' real starts.
  items.sort((a, b) => a.start - b.start || b.end - a.end);
  const laneFreeFrom: number[] = [];
  for (const item of items) {
    const lane = takeLane(laneFreeFrom, item.start, Math.max(item.end, item.start + minDuration));
    segments.push({ ...item, lane });
  }
  return { segments, laneCount: laneFreeFrom.length };
}

export interface TimelineLayout<TData = unknown> {
  /** Per resource: its bars. */
  rows: TimelineRowLayout<TData>[];
}

/** `layoutTimelineRow` for every resource; `groups[i]` holds the events of resource `i`. */
export function layoutTimeline<TData = unknown>(
  groups: ReadonlyArray<ReadonlyArray<NormalizedEvent<TData>>>,
  axis: TimelineAxis,
  options: TimelineRowOptions = {}
): TimelineLayout<TData> {
  return { rows: groups.map((events) => layoutTimelineRow(events, axis, options)) };
}

/** Top offset of each row given their heights, plus the total as the last entry. */
export function getRowOffsets(heights: ReadonlyArray<number>): number[] {
  const offsets = [0];
  for (const height of heights) offsets.push(offsets[offsets.length - 1] + height);
  return offsets;
}

/** Index of the row containing `y` (clamped to the first / last row). */
export function rowIndexAt(offsets: ReadonlyArray<number>, y: number): number {
  const count = offsets.length - 1;
  if (count <= 0) return 0;
  let low = 0;
  let high = count - 1;
  while (low < high) {
    const middle = (low + high + 1) >> 1;
    if (offsets[middle] <= y) low = middle;
    else high = middle - 1;
  }
  return low;
}

/**
 * The rows to render for a viewport: those intersecting
 * `[scrollTop - overscan, scrollTop + viewportHeight + overscan]`, as an
 * inclusive `[first, last]` pair (`[0, -1]` when there are no rows).
 */
export function getVisibleRows(
  offsets: ReadonlyArray<number>,
  scrollTop: number,
  viewportHeight: number,
  overscan: number = 0
): [number, number] {
  const count = offsets.length - 1;
  if (count <= 0) return [0, -1];
  const first = rowIndexAt(offsets, Math.max(0, scrollTop - overscan));
  const last = rowIndexAt(offsets, Math.max(0, scrollTop + viewportHeight + overscan));
  return [first, Math.max(first, last)];
}

/**
 * A pointer travel in px as a snapped axis-minute delta, clamped so that
 * `[start, end]` stays on the axis.
 */
export function dragToAxisDelta(distance: number, axis: TimelineAxis, start: number, end: number, step: number = axis.slotDuration): number {
  const unit = step > 0 ? step : axis.slotDuration;
  const raw = Math.round(((distance / axis.slotWidth) * axis.slotDuration) / unit) * unit;
  const lowest = -start;
  const highest = axis.length - end;
  if (lowest > highest) return 0;
  // `|| 0` turns a rounded `-0` into `0`.
  return Math.min(highest, Math.max(lowest, raw)) || 0;
}

/** The first shown day an axis position falls on (the end of the axis belongs to the last day). */
const dayIndexAt = (position: number, axis: TimelineAxis): number =>
  Math.min(axis.days.length - 1, Math.max(0, Math.floor(position / axis.span)));

const calendarDays = (from: Date, to: Date): number =>
  Math.round(
    (Date.UTC(to.getFullYear(), to.getMonth(), to.getDate()) - Date.UTC(from.getFullYear(), from.getMonth(), from.getDate())) /
      86_400_000
  );

/**
 * The times of `event` after its bar moved by `delta` axis minutes; its
 * duration is kept. An all-day event moves by whole shown days and its `end`
 * is reported the way `ScheduleEvent` carries it: its last day, inclusive.
 */
export function moveTimelineEvent(
  event: NormalizedEvent<unknown>,
  segment: Pick<TimelineSegment, 'start'>,
  axis: TimelineAxis,
  delta: number
): { start: Date; end: Date } {
  if (event.allDay) {
    const from = dayIndexAt(segment.start, axis);
    const to = Math.min(axis.days.length - 1, Math.max(0, from + Math.round(delta / axis.span)));
    const days = axis.days[from] && axis.days[to] ? calendarDays(axis.days[from], axis.days[to]) : 0;
    return { start: addDays(event.start, days), end: addDays(event.end, days - 1) };
  }
  const start = delta === 0 ? new Date(event.start) : axisToDate(segment.start + delta, axis);
  return { start, end: new Date(start.getTime() + (event.end.getTime() - event.start.getTime())) };
}

/** The times of `event` moved by `minutes` from the keyboard; an all-day event moves one day in that direction. */
export function shiftTimelineEvent(event: NormalizedEvent<unknown>, minutes: number): { start: Date; end: Date } {
  if (event.allDay) {
    const days = Math.sign(minutes);
    return { start: addDays(event.start, days), end: addDays(event.end, days - 1) };
  }
  const start = new Date(event.start.getTime() + minutes * 60_000);
  return { start, end: new Date(start.getTime() + (event.end.getTime() - event.start.getTime())) };
}

/**
 * A pointer travel in px on a bar's end edge as a slot-snapped axis-minute
 * delta: the bar keeps at least one slot and stays on the axis.
 */
export function dragToResizeDelta(distance: number, axis: TimelineAxis, start: number, end: number): number {
  const raw = Math.round(distance / axis.slotWidth) * axis.slotDuration;
  const lowest = Math.min(0, start + axis.slotDuration - end);
  const highest = axis.length - end;
  // `|| 0` turns a rounded `-0` into `0`.
  return Math.min(highest, Math.max(lowest, raw)) || 0;
}

/** The times of `event` after its end moved by `delta` axis minutes; never shorter than a minute. */
export function resizeTimelineEvent(
  event: NormalizedEvent<unknown>,
  segment: Pick<TimelineSegment, 'end'>,
  axis: TimelineAxis,
  delta: number
): { start: Date; end: Date } {
  const end = axisToDate(segment.end + delta, axis, 'end');
  const earliest = event.start.getTime() + 60_000;
  return { start: new Date(event.start), end: end.getTime() < earliest ? new Date(earliest) : end };
}
