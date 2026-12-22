import { useControllableState } from '@plocks/ui';
import type { CalendarType, CalendarValue } from './types';
import { collectDates } from './utils';

export interface PeriodSelectionProps {
  type?: CalendarType;
  value?: CalendarValue;
  defaultValue?: CalendarValue;
  onChange?: (value: CalendarValue) => void;
}

export function usePeriodSelection(
  { type = 'single', value, defaultValue, onChange }: PeriodSelectionProps,
  normalize: (date: Date) => Date,
) {
  const [current, change] = useControllableState<CalendarValue>({
    value,
    defaultValue,
    finalValue: null,
    onChange,
  });
  const dates = collectDates(current).map(normalize);
  function includes(date: Date) {
    const time = normalize(date).getTime();
    if (type === 'range' && dates.length === 2) return time >= +dates[0] && time <= +dates[1];
    return dates.some((item) => +item === time);
  }
  function select(date: Date) {
    const start = normalize(date);
    if (type === 'single') change(start);
    else if (type === 'multiple')
      change(includes(start) ? dates.filter((item) => +item !== +start) : [...dates, start]);
    else if (dates.length === 1) change(start < dates[0] ? [start, dates[0]] : [dates[0], start]);
    else change([start, null]);
  }
  return { dates, includes, select };
}

export function startOfQuarter(date: Date) {
  const start = new Date(date);
  start.setMonth(Math.floor(start.getMonth() / 3) * 3, 1);
  start.setHours(0, 0, 0, 0);
  return start;
}
