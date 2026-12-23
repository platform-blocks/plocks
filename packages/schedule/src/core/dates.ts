import type { DateInput, DayOfWeek, TimeInput } from './types';

export const MINUTES_PER_DAY = 1440;
export const DAYS_PER_WEEK = 7;
export const DEFAULT_WEEKEND_DAYS: readonly number[] = Object.freeze([0, 6]);

const MS_PER_MINUTE = 60_000;

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * A valid `Date` for `input`, or `null`. A `Date` is copied, never returned as
 * is. A date-only string (`'2026-03-05'`) is read as that calendar day in local
 * time — `new Date('2026-03-05')` would be UTC midnight, the day before in
 * timezones west of Greenwich.
 */
export const toDate = (input: DateInput | null | undefined): Date | null => {
  if (input === null || input === undefined) return null;
  let date: Date;
  if (input instanceof Date) {
    date = new Date(input.getTime());
  } else {
    const dateOnly = typeof input === 'string' ? DATE_ONLY.exec(input.trim()) : null;
    date = dateOnly ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3])) : new Date(input);
  }
  return Number.isNaN(date.getTime()) ? null : date;
};

export const startOfDay = (date: Date): Date => {
  const result = new Date(date);
  result.setHours(0, 0, 0, 0);
  return result;
};

/** `date` moved by whole calendar days (DST-safe: it keeps the wall-clock time). */
export const addDays = (date: Date, days: number): Date => {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
};

export const addMinutes = (date: Date, minutes: number): Date => new Date(date.getTime() + minutes * MS_PER_MINUTE);

/**
 * `date` moved by `months`, keeping the day of month where it exists and
 * clamping it otherwise (Jan 31 + 1 month = Feb 28/29).
 */
export const addMonths = (date: Date, months: number): Date => {
  const result = new Date(date);
  result.setDate(1);
  result.setMonth(result.getMonth() + months);
  const lastDay = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate();
  result.setDate(Math.min(date.getDate(), lastDay));
  return result;
};

export const startOfMonth = (date: Date): Date => new Date(date.getFullYear(), date.getMonth(), 1);

export const isSameDay = (a: Date, b: Date): boolean =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export const isSameMonth = (a: Date, b: Date): boolean =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth();

export const isWeekend = (date: Date, weekendDays: readonly number[] = DEFAULT_WEEKEND_DAYS): boolean =>
  weekendDays.includes(date.getDay());

/** A stable key for the calendar day of `date` (`2026-03-03`), in local time. */
export const dayKey = (date: Date): string =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/** Whole calendar days from `from` to `to` (negative when `to` is earlier); DST-safe. */
export const diffInDays = (from: Date, to: Date): number => {
  const a = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate());
  const b = Date.UTC(to.getFullYear(), to.getMonth(), to.getDate());
  return Math.round((b - a) / 86_400_000);
};

/** Minutes from local midnight. */
export const minutesOfDay = (date: Date): number => date.getHours() * 60 + date.getMinutes() + date.getSeconds() / 60;

/** `day` at `minutes` from midnight (wall-clock; `1440` is the next midnight). */
export const dateAtMinutes = (day: Date, minutes: number): Date => {
  const result = startOfDay(day);
  result.setHours(Math.floor(minutes / 60), Math.round(minutes % 60), 0, 0);
  return result;
};

const normalizeDayOfWeek = (value: number): DayOfWeek => ((((Math.trunc(value) % 7) + 7) % 7) as DayOfWeek);

type WeekInfo = { firstDay?: number };
type LocaleWithWeekInfo = Intl.Locale & { getWeekInfo?: () => WeekInfo; weekInfo?: WeekInfo };

const firstDayCache = new Map<string, DayOfWeek>();

/**
 * First day of the week of `locale` (`0` Sunday – `6` Saturday), read from
 * `Intl.Locale` week info. Runtimes without it (older Hermes) get Sunday.
 */
export const getLocaleFirstDayOfWeek = (locale?: string): DayOfWeek => {
  const key = locale ?? '';
  const cached = firstDayCache.get(key);
  if (cached !== undefined) return cached;
  let result: DayOfWeek = 0;
  try {
    if (locale && typeof Intl !== 'undefined' && typeof Intl.Locale === 'function') {
      const info = new Intl.Locale(locale) as LocaleWithWeekInfo;
      const week = typeof info.getWeekInfo === 'function' ? info.getWeekInfo() : info.weekInfo;
      // Intl counts Monday = 1 … Sunday = 7.
      if (week && typeof week.firstDay === 'number') result = normalizeDayOfWeek(week.firstDay);
    }
  } catch {
    result = 0;
  }
  firstDayCache.set(key, result);
  return result;
};

/** The explicit `firstDayOfWeek`, or the locale's. */
export const resolveFirstDayOfWeek = (firstDayOfWeek: number | undefined, locale?: string): DayOfWeek =>
  typeof firstDayOfWeek === 'number' ? normalizeDayOfWeek(firstDayOfWeek) : getLocaleFirstDayOfWeek(locale);

/** Midnight of the first day of the week containing `date`. */
export const startOfWeek = (date: Date, firstDayOfWeek: number = 0): Date => {
  const day = startOfDay(date);
  return addDays(day, -((day.getDay() - firstDayOfWeek + 7) % 7));
};

export interface WeekOptions {
  /** `0` (Sunday) – `6` (Saturday). @default 0 */
  firstDayOfWeek?: number;
  /** Include weekend days. @default true */
  withWeekendDays?: boolean;
  /** Which days are the weekend. @default [0, 6] */
  weekendDays?: readonly number[];
}

const keepDay = (date: Date, { withWeekendDays = true, weekendDays = DEFAULT_WEEKEND_DAYS }: WeekOptions): boolean =>
  withWeekendDays || !isWeekend(date, weekendDays);

/** The days (midnights) of the week containing `date`: 7, or fewer without weekend days. */
export const getWeekDays = (date: Date, options: WeekOptions = {}): Date[] => {
  const first = startOfWeek(date, options.firstDayOfWeek ?? 0);
  const days: Date[] = [];
  for (let index = 0; index < DAYS_PER_WEEK; index += 1) {
    const day = addDays(first, index);
    if (keepDay(day, options)) days.push(day);
  }
  return days;
};

export interface MonthWeeksOptions extends WeekOptions {
  /** Always six week rows, so the grid keeps its height while paging. @default false */
  consistentWeeks?: boolean;
}

/** The week rows of the month containing `date`; each row holds its visible days. */
export const getMonthWeeks = (date: Date, options: MonthWeeksOptions = {}): Date[][] => {
  const monthStart = startOfMonth(date);
  let cursor = startOfWeek(monthStart, options.firstDayOfWeek ?? 0);
  const weeks: Date[][] = [];
  for (let row = 0; row < 6; row += 1) {
    const inMonth = row === 0 || isSameMonth(cursor, monthStart);
    if (!inMonth && !options.consistentWeeks) break;
    weeks.push(getWeekDays(cursor, options));
    cursor = addDays(cursor, DAYS_PER_WEEK);
  }
  if (options.consistentWeeks) return weeks;
  // Without weekend days a row can hold no day of the month (a month starting on a Saturday).
  return weeks.filter((week) => week.some((day) => isSameMonth(day, monthStart)));
};

/** `count` consecutive days (midnights) from `start`, weekend days skipped when asked. */
export const getDayRange = (start: Date, count: number, options: WeekOptions = {}): Date[] => {
  const days: Date[] = [];
  const first = startOfDay(start);
  for (let index = 0; index < count; index += 1) {
    const day = addDays(first, index);
    if (keepDay(day, options)) days.push(day);
  }
  return days;
};

/**
 * Minutes from midnight for a `TimeInput`. Strings are `'H:mm'` / `'HH:mm'`
 * (optionally with seconds); numbers are minutes. The result is clamped to
 * `0`–`1440`; unparsable input gives `fallback`.
 */
export const parseTime = (input: TimeInput | null | undefined, fallback: number = 0): number => {
  let minutes: number;
  if (typeof input === 'number') {
    minutes = input;
  } else if (typeof input === 'string') {
    const match = /^\s*(\d{1,2})(?::(\d{1,2}))?(?::(\d{1,2}))?\s*$/.exec(input);
    if (!match) return fallback;
    minutes = Number(match[1]) * 60 + Number(match[2] ?? 0) + Number(match[3] ?? 0) / 60;
  } else {
    return fallback;
  }
  if (!Number.isFinite(minutes)) return fallback;
  return Math.min(MINUTES_PER_DAY, Math.max(0, minutes));
};

export type SnapMode = 'floor' | 'round' | 'ceil';

/** `minutes` snapped onto a grid of `slotDuration` minutes anchored at `origin`. */
export const snapMinutes = (
  minutes: number,
  slotDuration: number,
  mode: SnapMode = 'round',
  origin: number = 0
): number => {
  const step = slotDuration > 0 ? slotDuration : 1;
  const steps = (minutes - origin) / step;
  const snapped = mode === 'floor' ? Math.floor(steps) : mode === 'ceil' ? Math.ceil(steps) : Math.round(steps);
  return origin + snapped * step;
};

/** `date` snapped to a slot boundary of its own day (`slotDuration` minutes, from midnight). */
export const snapToSlot = (date: Date, slotDuration: number, mode: SnapMode = 'round'): Date =>
  dateAtMinutes(date, snapMinutes(minutesOfDay(date), slotDuration, mode));

/** Slot start times (minutes from midnight) between `minTime` and `maxTime`. */
export const getSlots = (minTime: number, maxTime: number, slotDuration: number): number[] => {
  const step = slotDuration > 0 ? slotDuration : 30;
  const slots: number[] = [];
  for (let minutes = minTime; minutes < maxTime; minutes += step) slots.push(minutes);
  return slots;
};

/** Clamp `date` into `[minDate, maxDate]` by calendar day. */
export const clampDay = (date: Date, minDate?: Date | null, maxDate?: Date | null): Date => {
  if (minDate && startOfDay(date) < startOfDay(minDate)) return new Date(minDate);
  if (maxDate && startOfDay(date) > startOfDay(maxDate)) return new Date(maxDate);
  return date;
};

/** Whether the calendar day of `date` lies outside `[minDate, maxDate]`. */
export const isDayOutOfRange = (date: Date, minDate?: Date | null, maxDate?: Date | null): boolean => {
  const day = startOfDay(date).getTime();
  if (minDate && day < startOfDay(minDate).getTime()) return true;
  if (maxDate && day > startOfDay(maxDate).getTime()) return true;
  return false;
};
