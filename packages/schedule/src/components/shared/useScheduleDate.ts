import { useCallback, useMemo } from 'react';
import { useControllableState, useLatestCallback } from '@plocks/ui';

import { toDate } from '../../core/dates';
import type { DateInput } from '../../core/types';

interface Options {
  date?: DateInput;
  defaultDate?: DateInput;
  onDateChange?: (date: Date) => void;
}

/**
 * The date a view shows, controlled or not. The returned `Date` keeps its
 * identity for as long as it names the same instant, whatever the `date` prop
 * is (a string, a number, a fresh `Date` per render), so memoized layout does
 * not rerun.
 */
export function useScheduleDate({ date, defaultDate, onDateChange }: Options): [Date, (next: Date) => void] {
  const controlled = date === undefined ? undefined : (toDate(date) ?? undefined)?.getTime();
  const notify = useLatestCallback((timestamp: number) => onDateChange?.(new Date(timestamp)));
  const [timestamp, setTimestamp] = useControllableState<number>({
    value: controlled,
    defaultValue: () => (toDate(defaultDate) ?? new Date()).getTime(),
    onChange: notify,
  });
  const current = useMemo(() => new Date(timestamp), [timestamp]);
  const setDate = useCallback((next: Date) => setTimestamp(next.getTime()), [setTimestamp]);
  return [current, setDate];
}

/** A stable `Date` (or `null`) for a `DateInput` prop. */
export function useDateProp(input: DateInput | null | undefined): Date | null {
  const timestamp = toDate(input)?.getTime();
  return useMemo(() => (timestamp === undefined ? null : new Date(timestamp)), [timestamp]);
}
