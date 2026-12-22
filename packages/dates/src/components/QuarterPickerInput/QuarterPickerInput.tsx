import React from 'react';
import { factory, useI18n, type FieldHandle } from '@plocks/ui';
import { QuarterPicker, type QuarterPickerProps } from '../QuarterPicker';
import { PeriodPickerField, type PeriodFieldProps } from '../DatePickerInput/PeriodPickerField';

export interface QuarterPickerInputProps extends PeriodFieldProps {
  quarterPickerProps?: Omit<QuarterPickerProps, 'value' | 'onChange' | 'defaultValue' | 'type'>;
}
export const QuarterPickerInput = factory<{ props: QuarterPickerInputProps; ref: FieldHandle }>(
  function QuarterPickerInput({ quarterPickerProps, locale, formatValue, ...props }, ref) {
    const { locale: appLocale, t } = useI18n();
    const format = (date: Date) =>
      (quarterPickerProps?.formatQuarter?.(Math.floor(date.getMonth() / 3) + 1, date.getFullYear()) ??
        'Q' + (Math.floor(date.getMonth() / 3) + 1)) +
      ' ' +
      new Intl.NumberFormat(locale ?? appLocale, { useGrouping: false }).format(date.getFullYear());
    return (
      <PeriodPickerField
        {...props}
        handleRef={ref}
        title={t('plocks.select_quarter')}
        formatValue={formatValue ?? format}
        renderPicker={(value, onChange) => (
          <QuarterPicker
            size={props.size}
            {...quarterPickerProps}
            type={props.type}
            value={value}
            onChange={onChange}
          />
        )}
      />
    );
  },
  { displayName: 'QuarterPickerInput' },
);
