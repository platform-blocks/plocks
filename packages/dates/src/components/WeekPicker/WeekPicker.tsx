import React from 'react';
import { Calendar } from '../Calendar/Calendar';
import type { CalendarProps } from '../Calendar/types';
import { dateUtils } from '../Calendar/utils';
import { usePeriodSelection, type PeriodSelectionProps } from '../Calendar/periodSelection';

export interface WeekPickerProps
  extends Omit<CalendarProps, keyof PeriodSelectionProps>, PeriodSelectionProps {}

/** Select calendar weeks. Each value is local midnight on its first day. */
export function WeekPicker({
  value,
  defaultValue,
  onChange,
  type,
  firstDayOfWeek = 0,
  getDayProps,
  ...calendar
}: WeekPickerProps) {
  const selection = usePeriodSelection({ value, defaultValue, onChange, type }, (date) =>
    dateUtils.startOfWeek(dateUtils.startOfDay(date), firstDayOfWeek),
  );
  return (
    <Calendar
      {...calendar}
      defaultDate={calendar.defaultDate ?? selection.dates[0]}
      firstDayOfWeek={firstDayOfWeek}
      type="single"
      value={selection.dates[0] ?? null}
      onChange={(date) => {
        if (date instanceof Date) selection.select(date);
      }}
      getDayProps={(date) => ({ selected: selection.includes(date), ...getDayProps?.(date) })}
    />
  );
}
