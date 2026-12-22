import React from 'react';
import { useControllableState, useI18n, useTheme } from '@plocks/ui';
import type { MonthPickerProps } from '../MonthPicker/types';
import { PickerGrid } from '../Calendar/PickerGrid';
import { getMonthGridWidth, stepUpSize } from '../Calendar/utils';
import { startOfQuarter, usePeriodSelection, type PeriodSelectionProps } from '../Calendar/periodSelection';

export interface QuarterPickerProps
  extends
    PeriodSelectionProps,
    Pick<
      MonthPickerProps,
      | 'year'
      | 'onYearChange'
      | 'minDate'
      | 'maxDate'
      | 'size'
      | 'hideHeader'
      | 'fullWidth'
      | 'style'
      | 'testID'
    > {
  formatQuarter?: (quarter: number, year: number) => string;
}

export function QuarterPicker({
  value,
  defaultValue,
  onChange,
  type,
  year,
  onYearChange,
  minDate,
  maxDate,
  size = 'md',
  fullWidth,
  hideHeader,
  formatQuarter = (quarter) => 'Q' + quarter,
  ...props
}: QuarterPickerProps) {
  const { t } = useI18n();
  const theme = useTheme();
  const selection = usePeriodSelection({ value, defaultValue, onChange, type }, startOfQuarter);
  const now = new Date();
  const [visibleYear, setYear] = useControllableState({
    value: year,
    defaultValue: selection.dates[0]?.getFullYear() ?? now.getFullYear(),
    onChange: onYearChange,
  });
  const quarters = [0, 3, 6, 9].map((month) => {
    const date = new Date(0);
    date.setFullYear(visibleYear, month, 1);
    date.setHours(0, 0, 0, 0);
    return date;
  });
  return (
    <PickerGrid
      items={quarters.map((date, index) => {
        const label = formatQuarter(index + 1, visibleYear);
        return {
          key: index,
          label,
          accessibilityLabel: label + ' ' + visibleYear,
          selected: selection.includes(date),
          current: +date === +startOfQuarter(now),
          disabled: !!(
            (minDate && date < startOfQuarter(minDate)) ||
            (maxDate && date > startOfQuarter(maxDate))
          ),
        };
      })}
      columns={4}
      onSelect={(index) => selection.select(quarters[index])}
      gridLabel={String(visibleYear)}
      textSize={stepUpSize(size)}
      aspectRatio={1.6}
      width={fullWidth ? undefined : getMonthGridWidth(theme, size)}
      title={String(visibleYear)}
      hideHeader={hideHeader}
      previousLabel={t('plocks.previous_year')}
      nextLabel={t('plocks.next_year')}
      onPrevious={() => setYear(visibleYear - 1)}
      onNext={() => setYear(visibleYear + 1)}
      style={props.style}
      testID={props.testID}
    />
  );
}
