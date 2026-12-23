import { addDays, addMonths, getWeekDays, startOfDay, startOfMonth, type WeekOptions } from './dates';
import { formatDayMedium, formatDayShort, formatFullDate, formatMonthYear, formatYear } from './format';
import type { ScheduleViewType } from './types';

export interface ViewRangeOptions extends WeekOptions {
  /** Days an agenda covers. @default 30 */
  agendaDays?: number;
  /** What the resource timeline covers. @default 'day' */
  timelineRange?: 'day' | 'week';
}

/** The view whose period a view pages by: a resource view pages like the day or week view. */
const periodOf = (view: ScheduleViewType, options: ViewRangeOptions): 'day' | 'week' | 'month' | 'year' | 'agenda' =>
  view === 'resource-day'
    ? 'day'
    : view === 'resource-timeline'
      ? options.timelineRange === 'week' ? 'week' : 'day'
      : view;

/** `date` moved one period of `view` forward (`1`) or back (`-1`). */
export const shiftDate = (
  date: Date,
  viewType: ScheduleViewType,
  direction: 1 | -1,
  options: ViewRangeOptions = {}
): Date => {
  const period = periodOf(viewType, options);
  if (period === 'day') {
    let next = addDays(date, direction);
    if (options.withWeekendDays === false) {
      const weekend = options.weekendDays ?? [0, 6];
      // Never loop forever on a week made only of weekend days.
      for (let guard = 0; guard < 7 && weekend.includes(next.getDay()); guard += 1) next = addDays(next, direction);
    }
    return next;
  }
  if (period === 'week') return addDays(date, 7 * direction);
  if (period === 'agenda') return addDays(date, (options.agendaDays ?? 30) * direction);
  if (period === 'year') return addMonths(date, 12 * direction);
  return addMonths(date, direction);
};

/** The first day and the exclusive end of what `view` shows around `date`. */
export const getViewRange = (
  date: Date,
  viewType: ScheduleViewType,
  options: ViewRangeOptions = {}
): { start: Date; end: Date } => {
  const view = periodOf(viewType, options);
  if (view === 'year') return { start: new Date(date.getFullYear(), 0, 1), end: new Date(date.getFullYear() + 1, 0, 1) };
  if (view === 'day') return { start: startOfDay(date), end: addDays(startOfDay(date), 1) };
  if (view === 'week') {
    const days = getWeekDays(date, options);
    const first = days[0] ?? startOfDay(date);
    const last = days[days.length - 1] ?? first;
    return { start: first, end: addDays(last, 1) };
  }
  if (view === 'agenda') {
    return { start: startOfDay(date), end: addDays(startOfDay(date), options.agendaDays ?? 30) };
  }
  const start = startOfMonth(date);
  return { start, end: addMonths(start, 1) };
};

/** Header title of a view: `2026`, `March 2026`, `Mar 1 – Mar 7, 2026`, `Tuesday, March 3, 2026`. */
export const formatViewTitle = (
  date: Date,
  viewType: ScheduleViewType,
  locale?: string,
  options: ViewRangeOptions = {}
): string => {
  const view = periodOf(viewType, options);
  if (view === 'year') return formatYear(date, locale);
  if (view === 'month') return formatMonthYear(date, locale);
  if (view === 'day') return formatFullDate(date, locale);
  const { start, end } = getViewRange(date, view, options);
  return `${formatDayShort(start, locale)} – ${formatDayMedium(addDays(end, -1), locale)}`;
};
