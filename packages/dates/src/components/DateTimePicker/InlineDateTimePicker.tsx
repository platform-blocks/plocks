import React, { useCallback, useMemo } from 'react';
import { View } from 'react-native';
import type { ViewStyle } from 'react-native';

import {
  a11yProps,
  factory,
  resolveSpacing,
  useControllableState,
  useLatestCallback,
  useStyleProps,
  useTheme,
} from '@plocks/ui';
import type { PlocksTheme } from '@plocks/ui';
import { CalendarWithPresets } from '../Calendar/CalendarWithPresets';
import type { DatePreset } from '../Calendar/DatePresets';
import type { CalendarValue } from '../Calendar/types';
import { dateUtils, getCalendarWidth } from '../Calendar/utils';
import { TimePicker } from '../TimePicker/TimePicker';
import type { TimePickerValue } from '../TimePicker/types';
import type { DateTimePanelProps, InlineDateTimePickerProps } from './types';

const DEFAULT_COLUMN_WIDTH = 64;
const DEFAULT_COLUMN_HEIGHT = 224;

const px = (value: number | 'auto'): number => (typeof value === 'number' ? value : 0);

/** Width of the wheels row: one column per unit, `spacing.xs` apart (as TimePicker lays them out). */
const getTimeWidth = (theme: PlocksTheme, props: DateTimePanelProps): number => {
  const columns = 2 + (props.withSeconds ? 1 : 0) + (props.timeFormat === 12 ? 1 : 0);
  const columnWidth = props.timePickerProps?.columnWidth ?? DEFAULT_COLUMN_WIDTH;
  return columns * columnWidth + (columns - 1) * px(resolveSpacing(theme, 'xs'));
};

/**
 * Width at which the calendar and the wheels sit side by side; anything
 * narrower stacks them. Containers that hug the panel size to this.
 */
export const getDateTimePanelWidth = (theme: PlocksTheme, props: DateTimePanelProps): number =>
  getCalendarWidth(theme, props.calendarProps?.size ?? props.size, props.calendarProps?.withCellSpacing) +
  px(resolveSpacing(theme, 'lg')) +
  getTimeWidth(theme, props);

/** `date` kept inside `[minDate, maxDate]`. */
const clamp = (date: Date, minDate?: Date, maxDate?: Date): Date => {
  if (minDate && date < minDate) return new Date(minDate);
  if (maxDate && date > maxDate) return new Date(maxDate);
  return date;
};

/**
 * Inline date + time selection (no input): the Calendar picks the day and the
 * TimePicker wheels the time of day, both editing one `Date`. They sit side
 * by side and wrap into a column when the container is narrower than the two.
 */
export const InlineDateTimePicker = factory<{ props: InlineDateTimePickerProps; ref: View }>(
  function InlineDateTimePicker(props, ref) {
    const {
      value,
      defaultValue,
      onChange,
      onPresetSelect,
      withSeconds = false,
      timeFormat = 24,
      minuteStep = 1,
      secondStep = 1,
      minDate,
      maxDate,
      presets,
      locale = 'en-US',
      size = 'md',
      calendarProps,
      timePickerProps,
      disabled = false,
      accessibilityLabel = 'Date and time',
      style,
      testID,
    } = props;

    const theme = useTheme();
    const spacingStyles = useStyleProps(props);
    const onChangeLatest = useLatestCallback(onChange);

    const [selected, setSelected] = useControllableState<Date | null>({
      value,
      defaultValue: defaultValue ?? null,
      finalValue: null,
      onChange: (next: Date | null) => {
        if (next) onChangeLatest(next);
      },
    });
    const current = selected ?? null;

    const commit = useCallback(
      (next: Date) => {
        if (disabled) return;
        setSelected(clamp(next, minDate, maxDate));
      },
      [disabled, setSelected, minDate, maxDate]
    );

    // A picked day keeps the time of day already chosen.
    const handleDay = (next: CalendarValue) => {
      if (!(next instanceof Date)) return;
      const result = new Date(next);
      if (current) {
        result.setHours(current.getHours(), current.getMinutes(), withSeconds ? current.getSeconds() : 0, 0);
      } else {
        result.setHours(0, 0, 0, 0);
      }
      commit(result);
    };

    // A picked time lands on the chosen day — today when there is none yet.
    const handleTime = (next: TimePickerValue) => {
      const result = current ? new Date(current) : dateUtils.startOfDay(new Date());
      result.setHours(next.hours, next.minutes, withSeconds ? next.seconds ?? 0 : 0, 0);
      commit(result);
    };

    const handlePreset = (next: Date, preset: DatePreset) => {
      if (disabled) return;
      const result = clamp(new Date(next), minDate, maxDate);
      setSelected(result);
      onPresetSelect?.(result, preset);
    };

    const time = useMemo<TimePickerValue | null>(
      () =>
        current
          ? {
              hours: current.getHours(),
              minutes: current.getMinutes(),
              ...(withSeconds ? { seconds: current.getSeconds() } : null),
            }
          : null,
      [current, withSeconds]
    );

    // The calendar disables whole days, so its limits are day boundaries; the
    // time of day is held to the exact limits by `clamp`.
    const firstDay = useMemo(() => (minDate ? dateUtils.startOfDay(minDate) : undefined), [minDate]);
    const lastDay = useMemo(() => (maxDate ? dateUtils.endOfDay(maxDate) : undefined), [maxDate]);

    const rootStyle = useMemo<ViewStyle>(
      () => ({
        flexDirection: 'row',
        flexWrap: 'wrap',
        alignItems: 'flex-start',
        justifyContent: 'center',
        gap: px(resolveSpacing(theme, 'lg')),
        maxWidth: '100%',
        opacity: disabled ? 0.5 : 1,
      }),
      [theme, disabled]
    );

    return (
      <View
        ref={ref}
        style={[rootStyle, spacingStyles, style]}
        testID={testID}
        {...a11yProps({ role: 'group', label: accessibilityLabel })}
      >
        <CalendarWithPresets
          size={size}
          locale={locale}
          defaultDate={current ?? undefined}
          {...calendarProps}
          static={disabled || calendarProps?.static}
          type="single"
          value={current}
          onChange={handleDay}
          minDate={firstDay}
          maxDate={lastDay}
          presets={presets}
          presetValue={current}
          presetsWithTime
          onPresetSelect={handlePreset}
        />
        <TimePicker
          value={time}
          onChange={handleTime}
          format={timeFormat}
          withSeconds={withSeconds}
          minuteStep={minuteStep}
          secondStep={secondStep}
          columnWidth={timePickerProps?.columnWidth ?? DEFAULT_COLUMN_WIDTH}
          columnHeight={timePickerProps?.columnHeight ?? DEFAULT_COLUMN_HEIGHT}
          disabled={disabled}
        />
      </View>
    );
  },
  { displayName: 'InlineDateTimePicker' }
);
