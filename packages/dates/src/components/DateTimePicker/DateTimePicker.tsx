import React, { useCallback, useState } from 'react';

import { factory, useControllableState, useI18n, useLatestCallback, useSlotStyles, useTheme } from '@plocks/ui';
import { useDropdownKind } from '../DatePickerInput/dropdownType';
import { PickerActions } from '../DatePickerInput/PickerActions';
import { getSheetWidthFor, PickerField } from '../DatePickerInput/PickerField';
import { usePickerDraft } from '../DatePickerInput/usePickerDraft';
import { formatDateTime, getDefaultValueFormat } from './format';
import { getDateTimePanelWidth, InlineDateTimePicker } from './InlineDateTimePicker';
import type { DateTimePickerHandle, DateTimePickerProps, DateTimePickerStylesNames } from './types';

/**
 * A form field that picks a date and a time in one panel — the Calendar and
 * the TimePicker wheels editing a single `Date`. The field is a button
 * announcing its label and value. In a sheet or modal the pick is a draft
 * until the submit button is pressed (`applyOnSubmit`, on by default).
 */
const DateTimePickerField = factory<{ props: DateTimePickerProps; ref: DateTimePickerHandle }>(
  function DateTimePicker(props, ref) {
    const {
      value,
      defaultValue,
      onChange,
      valueFormat,
      withSeconds = false,
      timeFormat = 24,
      minuteStep,
      secondStep,
      minDate,
      maxDate,
      presets,
      closeDropdownOnPresetSelect = false,
      locale = 'en-US',
      calendarProps,
      timePickerProps,
      placeholder = 'Pick date and time',
      clearable = false,
      dropdownType = 'modal',
      applyOnSubmit = true,
      submitButtonLabel,
      cancelLabel,
      modalTitle = 'Select date and time',
      onOpen,
      onClose,
      styles,
      ...fieldProps
    } = props;
    const slots = useSlotStyles<DateTimePickerStylesNames, DateTimePickerProps>('DateTimePicker', styles, props);

    const theme = useTheme();
    const { t } = useI18n();
    const onChangeLatest = useLatestCallback(onChange);

    const [selected, setValue] = useControllableState<Date | null>({
      value,
      defaultValue: defaultValue ?? null,
      finalValue: null,
      onChange: (next: Date | null) => onChangeLatest(next ?? null),
    });
    const current = selected ?? null;
    const [opened, setOpened] = useState(false);

    const kind = useDropdownKind(dropdownType);
    const draft = usePickerDraft<Date | null>({
      value: current,
      onCommit: setValue,
      enabled: applyOnSubmit && kind !== 'popover',
      opened,
    });

    const open = useCallback(() => {
      setOpened(true);
      onOpen?.();
    }, [onOpen]);

    const close = useCallback(() => {
      setOpened(false);
      onClose?.();
    }, [onClose]);

    const clearValue = useCallback(() => setValue(null), [setValue]);

    const format = valueFormat || getDefaultValueFormat(timeFormat, withSeconds);
    const displayValue = current ? formatDateTime(current, format, locale) : '';

    const panelProps = { withSeconds, timeFormat, calendarProps, timePickerProps };

    return (
      <PickerField
        {...fieldProps}
        styles={slots}
        handleRef={ref}
        placeholder={placeholder}
        clearable={clearable}
        displayValue={displayValue}
        hasValue={!!current}
        opened={opened}
        onOpenRequest={open}
        onCloseRequest={close}
        onClearValue={clearValue}
        dropdownType={dropdownType}
        panelTitle={modalTitle}
        panelWidth={getSheetWidthFor(theme, getDateTimePanelWidth(theme, panelProps))}
        icon="calendar"
      >
        <InlineDateTimePicker
          {...panelProps}
          value={draft.value}
          onChange={draft.setValue}
          // Closing on a preset commits it, draft or not.
          onPresetSelect={
            closeDropdownOnPresetSelect
              ? (next) => {
                  draft.commit(next);
                  close();
                }
              : undefined
          }
          minuteStep={minuteStep}
          secondStep={secondStep}
          minDate={minDate}
          maxDate={maxDate}
          presets={presets}
          locale={locale}
          size={calendarProps?.size}
          accessibilityLabel={modalTitle}
        />
        {draft.drafting ? (
          <PickerActions
            onCancel={close}
            cancelLabel={cancelLabel}
            onDone={() => {
              draft.apply();
              close();
            }}
            doneLabel={submitButtonLabel}
          />
        ) : (
          <PickerActions onDone={close} doneLabel={submitButtonLabel ?? t('plocks.done')} />
        )}
      </PickerField>
    );
  },
  { displayName: 'DateTimePicker' }
);

/** The date and time field. `DateTimePicker.Inline` is the same panel without the field (also exported as `InlineDateTimePicker`). */
export const DateTimePicker = Object.assign(DateTimePickerField, { Inline: InlineDateTimePicker });
