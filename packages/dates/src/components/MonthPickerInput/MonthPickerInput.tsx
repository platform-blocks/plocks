import React, { useCallback, useMemo, useState } from 'react';

import { factory, useControllableState, useSlotStyles } from '@plocks/ui';
import { useDropdownKind } from '../DatePickerInput/dropdownType';
import { PickerActions } from '../DatePickerInput/PickerActions';
import { PickerField } from '../DatePickerInput/PickerField';
import { usePickerDraft } from '../DatePickerInput/usePickerDraft';
import { MonthPicker } from '../MonthPicker';
import type { MonthPickerInputHandle, MonthPickerInputProps, MonthPickerInputStylesNames } from './types';

const DEFAULT_FORMAT_OPTIONS: Intl.DateTimeFormatOptions = {
  month: 'long',
  year: 'numeric',
};

/**
 * A form field that opens a month grid in a sheet (or a desktop dropdown with
 * `dropdownType="popover"`). The field is a button announcing its label and
 * the chosen month.
 */
export const MonthPickerInput = factory<{ props: MonthPickerInputProps; ref: MonthPickerInputHandle }>(
  function MonthPickerInput(props, ref) {
    const {
      value,
      defaultValue,
      onChange,
      locale = 'en-US',
      formatOptions,
      formatValue,
      placeholder = 'Select month',
      clearable = false,
      closeOnSelect = true,
      monthPickerProps,
      withNativeLevelSelect,
      yearsSelectRange,
      modalTitle = 'Select month',
      dropdownType = 'modal',
      applyOnSubmit = false,
      applyLabel,
      cancelLabel,
      size = 'md',
      onOpen,
      onClose,
      styles,
      ...fieldProps
    } = props;
    const slots = useSlotStyles<MonthPickerInputStylesNames, MonthPickerInputProps>('MonthPickerInput', styles, props);

    const [opened, setOpened] = useState(false);
    const [selectedValue, setValue] = useControllableState<Date | null>({
      value,
      defaultValue: defaultValue ?? null,
      finalValue: null,
      onChange,
    });
    const currentValue = selectedValue ?? null;

    // `applyOnSubmit`: a sheet / modal edits a draft that Apply commits.
    const kind = useDropdownKind(dropdownType);
    const draft = usePickerDraft<Date | null>({
      value: currentValue,
      onCommit: setValue,
      enabled: applyOnSubmit && kind !== 'popover',
      opened,
    });
    const setPanelValue = draft.setValue;
    const drafting = draft.drafting;

    const formatter = useMemo(() => {
      if (typeof formatValue === 'function') return formatValue;
      const intl = new Intl.DateTimeFormat(locale, formatOptions ?? DEFAULT_FORMAT_OPTIONS);
      return (date: Date) => intl.format(date);
    }, [formatValue, formatOptions, locale]);

    const open = useCallback(() => {
      setOpened(true);
      onOpen?.();
    }, [onOpen]);

    const close = useCallback(() => {
      setOpened(false);
      onClose?.();
    }, [onClose]);

    const { onChange: monthPickerOnChange, ...restMonthPickerProps } = monthPickerProps ?? {};

    const handleMonthChange = useCallback(
      (next: Date | null) => {
        setPanelValue(next);
        monthPickerOnChange?.(next ?? null);
        // A draft waits for Apply.
        if (closeOnSelect && next && !drafting) close();
      },
      [setPanelValue, monthPickerOnChange, closeOnSelect, close, drafting]
    );

    const clearValue = useCallback(() => setValue(null), [setValue]);
    const displayValue = currentValue ? formatter(currentValue) : '';

    return (
      <PickerField
        {...fieldProps}
        styles={slots}
        handleRef={ref}
        size={size}
        placeholder={placeholder}
        clearable={clearable}
        displayValue={displayValue}
        hasValue={!!currentValue}
        opened={opened}
        onOpenRequest={open}
        onCloseRequest={close}
        onClearValue={clearValue}
        dropdownType={dropdownType}
        panelTitle={modalTitle}
        panelWidth={360}
        icon="calendar"
      >
        <MonthPicker
          {...restMonthPickerProps}
          withNativeLevelSelect={withNativeLevelSelect ?? restMonthPickerProps.withNativeLevelSelect}
          yearsSelectRange={yearsSelectRange ?? restMonthPickerProps.yearsSelectRange}
          value={draft.value}
          onChange={handleMonthChange}
          locale={restMonthPickerProps.locale ?? locale}
          size={restMonthPickerProps.size ?? size}
        />
        {drafting ? (
          <PickerActions
            onCancel={close}
            cancelLabel={cancelLabel}
            onDone={() => {
              draft.apply();
              close();
            }}
            doneLabel={applyLabel}
          />
        ) : null}
      </PickerField>
    );
  },
  { displayName: 'MonthPickerInput' }
);
