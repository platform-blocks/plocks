import { useCallback, useEffect, useRef, useState } from 'react';
import type { View } from 'react-native';
import { consumeEvent, focusNode, readKey, useLatestCallback, type KeyboardEventLike } from '@plocks/ui';

import { addDays, addMonths, dayKey, isDayOutOfRange, isSameMonth, startOfMonth } from '../../core/dates';

interface Options {
  /** The date the grid shows. */
  date: Date;
  setDate: (date: Date) => void;
  /** Rows of visible days. */
  weeks: ReadonlyArray<ReadonlyArray<Date>>;
  minDate: Date | null;
  maxDate: Date | null;
  isRTL: boolean;
  /** Space was pressed on a day (Enter is the Pressable's own press). */
  onActivate: (day: Date) => void;
  /** The day that is the tab stop when the user has not moved focus. */
  preferredDay?: Date | null;
  /**
   * What the grid shows: one month, or the twelve months of a year (`weeks`
   * then holds every week row of the year). Leaving it pages the grid.
   * @default 'month'
   */
  period?: 'month' | 'year';
}

const isSameYear = (a: Date, b: Date): boolean => a.getFullYear() === b.getFullYear();

export interface MonthGridCellProps {
  ref: (node: View | null) => void;
  tabIndex: 0 | -1;
  onKeyDown: (event: KeyboardEventLike) => void;
  onFocus: () => void;
}

/**
 * Roving focus over a month grid (web): one tab stop; arrow keys move by day
 * and week, Home / End go to the ends of the week, PageUp / PageDown change
 * month. Moving past the shown month pages the grid and keeps focus on the day.
 */
export function useMonthGridKeyboard({
  date,
  setDate,
  weeks,
  minDate,
  maxDate,
  isRTL,
  onActivate,
  preferredDay,
  period = 'month',
}: Options) {
  const isSamePeriod = period === 'year' ? isSameYear : isSameMonth;
  const [focusedDay, setFocusedDay] = useState<Date | null>(null);
  const nodes = useRef(new Map<string, View>());
  const pendingFocus = useRef<string | null>(null);

  const visibleKeys = new Set<string>();
  for (const week of weeks) for (const day of week) visibleKeys.add(dayKey(day));

  const fallback = preferredDay && visibleKeys.has(dayKey(preferredDay))
    ? preferredDay
    : visibleKeys.has(dayKey(date)) ? date : (weeks[0]?.find((day) => isSamePeriod(day, date)) ?? startOfMonth(date));
  const active = focusedDay && visibleKeys.has(dayKey(focusedDay)) && isSamePeriod(focusedDay, date) ? focusedDay : fallback;
  const activeKey = dayKey(active);

  useEffect(() => {
    const key = pendingFocus.current;
    if (!key) return;
    const node = nodes.current.get(key);
    if (node) {
      pendingFocus.current = null;
      focusNode(node);
    }
  });

  const moveTo = useCallback(
    (target: Date, direction: 1 | -1) => {
      let next = target;
      // Skip days the grid hides (weekend columns). Every row is read: a row may be partial.
      const shown = new Set<number>();
      for (let row = 0; row < weeks.length && shown.size < 7; row += 1) for (const day of weeks[row]) shown.add(day.getDay());
      for (let guard = 0; guard < 7 && shown.size > 0 && !shown.has(next.getDay()); guard += 1) {
        next = addDays(next, direction);
      }
      if (isDayOutOfRange(next, minDate, maxDate)) return;
      pendingFocus.current = dayKey(next);
      setFocusedDay(next);
      if (!isSamePeriod(next, date)) setDate(next);
    },
    [date, isSamePeriod, maxDate, minDate, setDate, weeks]
  );

  const handleKeyDown = useLatestCallback((event: KeyboardEventLike, day: Date) => {
    const { key, ctrl, meta, alt } = readKey(event);
    if (ctrl || meta || alt) return;
    const horizontal = isRTL ? -1 : 1;
    const week = weeks.find((row) => row.some((item) => dayKey(item) === dayKey(day)));
    switch (key) {
      case 'ArrowLeft':
        consumeEvent(event);
        moveTo(addDays(day, -horizontal), -horizontal as 1 | -1);
        break;
      case 'ArrowRight':
        consumeEvent(event);
        moveTo(addDays(day, horizontal), horizontal as 1 | -1);
        break;
      case 'ArrowUp':
        consumeEvent(event);
        moveTo(addDays(day, -7), -1);
        break;
      case 'ArrowDown':
        consumeEvent(event);
        moveTo(addDays(day, 7), 1);
        break;
      case 'Home':
        consumeEvent(event);
        if (week) moveTo(week[0], 1);
        break;
      case 'End':
        consumeEvent(event);
        if (week) moveTo(week[week.length - 1], -1);
        break;
      case 'PageUp':
        consumeEvent(event);
        moveTo(addMonths(day, -1), -1);
        break;
      case 'PageDown':
        consumeEvent(event);
        moveTo(addMonths(day, 1), 1);
        break;
      case ' ':
      case 'Spacebar':
        consumeEvent(event);
        onActivate(day);
        break;
      default:
    }
  });

  const register = useCallback((key: string, node: View | null) => {
    if (node) nodes.current.set(key, node);
    else nodes.current.delete(key);
  }, []);
  const handleFocus = useLatestCallback((day: Date) => {
    if (!focusedDay || dayKey(focusedDay) !== dayKey(day)) setFocusedDay(day);
  });

  const getCellProps = (day: Date): MonthGridCellProps => {
    const key = dayKey(day);
    return {
      ref: (node) => register(key, node),
      tabIndex: key === activeKey ? 0 : -1,
      onKeyDown: (event) => handleKeyDown(event, day),
      onFocus: () => handleFocus(day),
    };
  };

  /**
   * `getCellProps` builds the props of one cell. The three handlers beside it
   * are the same thing with stable identities, for grids that memoize their
   * rows (the year view): `register(dayKey, node)`, `onKeyDown(event, day)`,
   * `onFocus(day)`.
   */
  return { getCellProps, activeKey, register, onKeyDown: handleKeyDown, onFocus: handleFocus };
}
