import { isSameDay } from './dates';
import { lastDayOf } from './events';
import type { NormalizedEvent } from './types';
import type { ScheduleLabels } from './labels';

const formatterCache = new Map<string, Intl.DateTimeFormat>();

/** A cached `Intl.DateTimeFormat`; an invalid locale falls back to the runtime default. */
export const getFormatter = (locale: string | undefined, name: string, options: Intl.DateTimeFormatOptions) => {
  const key = `${locale ?? ''}|${name}`;
  let formatter = formatterCache.get(key);
  if (!formatter) {
    try {
      formatter = new Intl.DateTimeFormat(locale, options);
    } catch {
      formatter = new Intl.DateTimeFormat(undefined, options);
    }
    formatterCache.set(key, formatter);
  }
  return formatter;
};

/** Intl separates the time from AM/PM with a narrow no-break space; labels use plain spaces. */
const plainSpaces = (value: string): string => value.replace(/[\u00a0\u202f]/g, ' ');

const format = (date: Date, locale: string | undefined, name: string, options: Intl.DateTimeFormatOptions) =>
  plainSpaces(getFormatter(locale, name, options).format(date));

/** `March 2026` */
export const formatMonthYear = (date: Date, locale?: string) =>
  format(date, locale, 'month-year', { month: 'long', year: 'numeric' });

/** `2026` */
export const formatYear = (date: Date, locale?: string) => format(date, locale, 'year', { year: 'numeric' });

/** `March` */
export const formatMonthLong = (date: Date, locale?: string) => format(date, locale, 'month-long', { month: 'long' });

/** `T` — a one-letter weekday for the mini months of the year view. */
export const formatWeekdayNarrow = (date: Date, locale?: string) =>
  format(date, locale, 'weekday-narrow', { weekday: 'narrow' });

/** `Tuesday, March 3` (en-US) / `Tuesday 3 March` (en-GB) */
export const formatDayLong = (date: Date, locale?: string) =>
  format(date, locale, 'day-long', { weekday: 'long', day: 'numeric', month: 'long' });

/** `Tuesday, March 3, 2026` */
export const formatFullDate = (date: Date, locale?: string) =>
  format(date, locale, 'full', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

/** `Mar 3` */
export const formatDayShort = (date: Date, locale?: string) =>
  format(date, locale, 'day-short', { day: 'numeric', month: 'short' });

/** `Mar 3, 2026` */
export const formatDayMedium = (date: Date, locale?: string) =>
  format(date, locale, 'day-medium', { day: 'numeric', month: 'short', year: 'numeric' });

/** `Tue` */
export const formatWeekdayShort = (date: Date, locale?: string) =>
  format(date, locale, 'weekday-short', { weekday: 'short' });

/** `Tuesday` */
export const formatWeekdayLong = (date: Date, locale?: string) =>
  format(date, locale, 'weekday-long', { weekday: 'long' });

/** `2:00 PM` / `14:00` */
export const formatTime = (date: Date, locale?: string) =>
  format(date, locale, 'time', { hour: 'numeric', minute: '2-digit' });

/** Hour labels of a time grid: `2 PM` on the hour, `2:30 PM` otherwise. */
export const formatSlotTime = (date: Date, locale?: string) =>
  date.getMinutes() === 0 && usesDayPeriod(locale)
    ? format(date, locale, 'hour', { hour: 'numeric' })
    : formatTime(date, locale);

const dayPeriodCache = new Map<string, boolean>();

function usesDayPeriod(locale?: string): boolean {
  const key = locale ?? '';
  let result = dayPeriodCache.get(key);
  if (result === undefined) {
    result = !!getFormatter(locale, 'time', { hour: 'numeric', minute: '2-digit' }).resolvedOptions().hour12;
    dayPeriodCache.set(key, result);
  }
  return result;
}

const dayPeriodOf = (date: Date, locale?: string): string | undefined => {
  const formatter = getFormatter(locale, 'time', { hour: 'numeric', minute: '2-digit' });
  if (typeof formatter.formatToParts !== 'function') return undefined;
  return formatter.formatToParts(date).find((part) => part.type === 'dayPeriod')?.value;
};

/**
 * `2:00 to 3:00 PM`: the start drops its AM/PM when the end carries the same
 * one. The joining word comes from `labels.timeRange`.
 */
export const formatTimeRange = (
  start: Date,
  end: Date,
  locale: string | undefined,
  labels: Pick<ScheduleLabels, 'timeRange'>
): string => {
  let from = formatTime(start, locale);
  const to = formatTime(end, locale);
  const period = dayPeriodOf(start, locale);
  if (period && period === dayPeriodOf(end, locale) && isSameDay(start, end)) {
    from = from.replace(plainSpaces(period), '').trim();
  }
  return labels.timeRange(from, to);
};

/** What an event shows as its time: the all-day label, a time range, or dated ends for a multi-day event. */
export const formatEventTime = (
  event: NormalizedEvent<unknown>,
  locale: string | undefined,
  labels: Pick<ScheduleLabels, 'timeRange' | 'allDay'>
): string => {
  if (event.allDay) return labels.allDay;
  if (isSameDay(event.start, lastDayOf(event))) {
    // An end at midnight belongs to the start's day for display purposes.
    return formatTimeRange(event.start, event.end, locale, labels);
  }
  return labels.timeRange(
    `${formatDayShort(event.start, locale)} ${formatTime(event.start, locale)}`,
    `${formatDayShort(event.end, locale)} ${formatTime(event.end, locale)}`
  );
};

/**
 * Accessible name of an event: `Title, Tuesday, March 3, 2:00 to 3:00 PM`.
 * All-day events read `Title, Tuesday, March 3, All day`; multi-day ones name
 * both ends.
 */
export const formatEventLabel = (
  event: NormalizedEvent<unknown>,
  locale: string | undefined,
  labels: Pick<ScheduleLabels, 'timeRange' | 'allDay'>
): string => {
  const lastDay = lastDayOf(event);
  if (isSameDay(event.start, lastDay)) {
    return `${event.title}, ${formatDayLong(event.start, locale)}, ${formatEventTime(event, locale, labels)}`;
  }
  if (event.allDay) {
    const range = labels.timeRange(formatDayLong(event.start, locale), formatDayLong(lastDay, locale));
    return `${event.title}, ${range}, ${labels.allDay}`;
  }
  const range = labels.timeRange(
    `${formatDayLong(event.start, locale)} ${formatTime(event.start, locale)}`,
    `${formatDayLong(event.end, locale)} ${formatTime(event.end, locale)}`
  );
  return `${event.title}, ${range}`;
};
