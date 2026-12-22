import React from 'react';
import { factory, useI18n, type FieldHandle } from '@plocks/ui';
import { WeekPicker, type WeekPickerProps } from '../WeekPicker';
import { PeriodPickerField, type PeriodFieldProps } from '../DatePickerInput/PeriodPickerField';
import { dateUtils } from '../Calendar/utils';

export interface WeekPickerInputProps extends PeriodFieldProps {
  weekPickerProps?: Omit<WeekPickerProps, 'value' | 'onChange' | 'defaultValue' | 'type'>;
}
export const WeekPickerInput = factory<{ props: WeekPickerInputProps; ref: FieldHandle }>(
  function WeekPickerInput({ weekPickerProps, locale, formatValue, ...props }, ref) {
    const { locale: appLocale, t } = useI18n();
    const formatter = new Intl.DateTimeFormat(locale ?? appLocale, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    const format = (date: Date) => {
      const start = dateUtils.startOfWeek(date, weekPickerProps?.firstDayOfWeek);
      return formatter.format(start) + ' – ' + formatter.format(dateUtils.addDays(start, 6));
    };
    return (
      <PeriodPickerField
        {...props}
        handleRef={ref}
        title={t('plocks.select_week')}
        formatValue={formatValue ?? format}
        renderPicker={(value, onChange) => (
          <WeekPicker
            size={props.size}
            locale={locale ?? appLocale}
            {...weekPickerProps}
            type={props.type}
            value={value}
            onChange={onChange}
          />
        )}
      />
    );
  },
  { displayName: 'WeekPickerInput' },
);
