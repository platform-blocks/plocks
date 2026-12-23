import React, { useCallback, useState } from 'react';

import { factory, useControllableState, useSlotStyles } from '@plocks/ui';
import { useDropdownKind } from '../DatePickerInput/dropdownType';
import { PickerActions } from '../DatePickerInput/PickerActions';
import { PickerField } from '../DatePickerInput/PickerField';
import { usePickerDraft } from '../DatePickerInput/usePickerDraft';
import { YearPicker } from '../YearPicker';
import type { YearPickerInputHandle, YearPickerInputProps, YearPickerInputStylesNames } from './types';

const defaultFormat = (date: Date) => date.getFullYear().toString();

/**
 * A form field that opens a year grid in a sheet (or a desktop dropdown with
 * `dropdownType="popover"`). The field is a button announcing its label and
 * the chosen year.
 */
export const YearPickerInput = factory<{ props: YearPickerInputProps; ref: YearPickerInputHandle }>(
  function YearPickerInput(props, ref) {
    const {
      value,
      defaultValue,
      onChange,
      formatValue = defaultFormat,
      placeholder = 'Select year',
      clearable = false,
      closeOnSelect = true,
      yearPickerProps,
      modalTitle = 'Select year',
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
    const slots = useSlotStyles<YearPickerInputStylesNames, YearPickerInputProps>('YearPickerInput', styles, props);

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

    const open = useCallback(() => {
      setOpened(true);
      onOpen?.();
    }, [onOpen]);

    const close = useCallback(() => {
      setOpened(false);
      onClose?.();
    }, [onClose]);

    const { onChange: yearPickerOnChange, ...restYearPickerProps } = yearPickerProps ?? {};

    const handleYearChange = useCallback(
      (next: Date | null) => {
        setPanelValue(next);
        yearPickerOnChange?.(next ?? null);
        // A draft waits for Apply.
        if (closeOnSelect && next && !drafting) close();
      },
      [setPanelValue, yearPickerOnChange, closeOnSelect, close, drafting]
    );

    const clearValue = useCallback(() => setValue(null), [setValue]);
    const displayValue = currentValue ? formatValue(currentValue) : '';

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
        <YearPicker
          {...restYearPickerProps}
          value={draft.value}
          onChange={handleYearChange}
          size={restYearPickerProps.size ?? size}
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
  { displayName: 'YearPickerInput' }
);
