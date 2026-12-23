import React from 'react';
import { factory, useI18n, useSlotStyles, type FieldHandle, type StylesApiProps } from '@plocks/ui';
import { WeekPicker, type WeekPickerProps } from '../WeekPicker';
import { PeriodPickerField, type PeriodFieldProps } from '../DatePickerInput/PeriodPickerField';
import type { PickerFieldStylesNames } from '../DatePickerInput/PickerField';
import { dateUtils } from '../Calendar/utils';

/**
 * Named parts of a WeekPickerInput, for the `styles` prop and
 * `theme.components.WeekPickerInput.styles`.
 *
 * - `root` — the outer wrapper (label, trigger and messages)
 * - `label` — the label text
 * - `description` — the description text under the label
 * - `error` — the error message text
 * - `helperText` — the helper (or success) message text
 * - `frame` — the bordered trigger box
 * - `input` — the formatted value / placeholder text
 * - `startSection` — wrapper around `startSection`
 * - `endSection` — wrapper around the trailing icon
 * - `pills` — the row of pills drawn over the value (`valueDisplay="pills"`)
 * - `pill` — one pill
 * - `dropdown` — the anchored popover surface (`dropdownType="popover"`)
 */
export type WeekPickerInputStylesNames = PickerFieldStylesNames;

export interface WeekPickerInputProps
  extends PeriodFieldProps,
    StylesApiProps<WeekPickerInputStylesNames, WeekPickerInputProps> {
  weekPickerProps?: Omit<WeekPickerProps, 'value' | 'onChange' | 'defaultValue' | 'type'>;
}
export const WeekPickerInput = factory<{ props: WeekPickerInputProps; ref: FieldHandle }>(
  function WeekPickerInput(allProps, ref) {
    const { weekPickerProps, locale, formatValue, styles, ...props } = allProps;
    const slots = useSlotStyles<WeekPickerInputStylesNames, WeekPickerInputProps>('WeekPickerInput', styles, allProps);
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
        styles={slots}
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
