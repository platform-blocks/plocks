import React from 'react';
import { View } from 'react-native';
import type { ViewStyle } from 'react-native';

import { useControllableState } from '@plocks/ui';
import { Calendar } from './Calendar';
import { DatePresets, type DatePreset } from './DatePresets';
import type { CalendarProps } from './types';

export interface CalendarWithPresetsProps extends CalendarProps {
  /** Quick-pick dates rendered as buttons under the calendar. */
  presets?: readonly DatePreset[];
  /** The date a matching preset is shown as pressed for. */
  presetValue?: Date | null;
  /** Match presets on the time of day too (date + time pickers). @default false */
  presetsWithTime?: boolean;
  /** Called with the resolved date of the pressed preset (the view has already moved to it). */
  onPresetSelect?: (date: Date, preset: DatePreset) => void;
}

const ROOT: ViewStyle = { alignItems: 'center', maxWidth: '100%' };

/**
 * Internal: a Calendar with a row of preset buttons under it. It owns the
 * visible month (unless `date` controls it) so that picking a preset also
 * brings its month into view.
 */
export function CalendarWithPresets({
  presets,
  presetValue,
  presetsWithTime,
  onPresetSelect,
  date,
  defaultDate,
  onDateChange,
  ...calendar
}: CalendarWithPresetsProps) {
  const [viewDate, setViewDate] = useControllableState<Date>({
    value: date,
    defaultValue: () => defaultDate ?? new Date(),
    onChange: onDateChange,
  });

  return (
    <View style={ROOT}>
      <Calendar {...calendar} date={viewDate} onDateChange={setViewDate} />
      {presets && presets.length > 0 ? (
        <DatePresets
          presets={presets}
          value={presetValue}
          withTime={presetsWithTime}
          minDate={calendar.minDate}
          maxDate={calendar.maxDate}
          disabled={calendar.static}
          onSelect={(next, preset) => {
            setViewDate(next);
            onPresetSelect?.(next, preset);
          }}
        />
      ) : null}
    </View>
  );
}
