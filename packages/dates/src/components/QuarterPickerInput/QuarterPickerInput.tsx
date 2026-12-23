import React from 'react';
import { factory, useI18n, useSlotStyles, type FieldHandle, type StylesApiProps } from '@plocks/ui';
import { QuarterPicker, type QuarterPickerProps } from '../QuarterPicker';
import { PeriodPickerField, type PeriodFieldProps } from '../DatePickerInput/PeriodPickerField';
import type { PickerFieldStylesNames } from '../DatePickerInput/PickerField';

/**
 * Named parts of a QuarterPickerInput, for the `styles` prop and
 * `theme.components.QuarterPickerInput.styles`.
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
export type QuarterPickerInputStylesNames = PickerFieldStylesNames;

export interface QuarterPickerInputProps
  extends PeriodFieldProps,
    StylesApiProps<QuarterPickerInputStylesNames, QuarterPickerInputProps> {
  quarterPickerProps?: Omit<QuarterPickerProps, 'value' | 'onChange' | 'defaultValue' | 'type'>;
}
export const QuarterPickerInput = factory<{ props: QuarterPickerInputProps; ref: FieldHandle }>(
  function QuarterPickerInput(allProps, ref) {
    const { quarterPickerProps, locale, formatValue, styles, ...props } = allProps;
    const slots = useSlotStyles<QuarterPickerInputStylesNames, QuarterPickerInputProps>('QuarterPickerInput', styles, allProps);
    const { locale: appLocale, t } = useI18n();
    const format = (date: Date) =>
      (quarterPickerProps?.formatQuarter?.(Math.floor(date.getMonth() / 3) + 1, date.getFullYear()) ??
        'Q' + (Math.floor(date.getMonth() / 3) + 1)) +
      ' ' +
      new Intl.NumberFormat(locale ?? appLocale, { useGrouping: false }).format(date.getFullYear());
    return (
      <PeriodPickerField
        {...props}
        styles={slots}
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
