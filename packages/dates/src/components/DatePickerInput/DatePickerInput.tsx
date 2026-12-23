import React, { useCallback, useMemo, useState } from 'react';
import { View } from 'react-native';
import type { ViewStyle } from 'react-native';

import {
  factory,
  useLatestCallback,
  useSlotStyles,
  useTheme,
  useControllableState,
} from '@plocks/ui';
import { CalendarWithPresets } from '../Calendar/CalendarWithPresets';
import { resolvePresetDate, type DatePreset } from '../Calendar/DatePresets';
import { collectDates, getCalendarWidth } from '../Calendar/utils';
import { dateUtils, extractFirstDate } from '../DatePicker/utils';
import { useDropdownKind } from './dropdownType';
import { PickerActions } from './PickerActions';
import { getSheetWidthFor, PickerField, type PickerPill } from './PickerField';
import { usePickerDraft } from './usePickerDraft';
import type {
  CalendarLevel,
  CalendarValue,
  DatePickerInputHandle,
  DatePickerInputProps,
  DatePickerInputStylesNames,
  DatePickerPreset,
} from './types';

const DEFAULT_TITLES = {
  single: 'Select date',
  multiple: 'Select dates',
  range: 'Select date range',
} as const;

const PANEL_CENTER: ViewStyle = { alignItems: 'center' };

/** A preset as the calendar's preset row takes it, and the value it stands for. */
interface ResolvedPreset {
  preset: DatePreset;
  /** `[start, end]` for a range preset. */
  range: readonly [Date, Date] | null;
}

function resolvePreset(preset: DatePickerPreset): ResolvedPreset {
  const raw = typeof preset.value === 'function' ? preset.value() : preset.value;
  if (Array.isArray(raw)) {
    const start = resolvePresetDate(raw[0] as Date | string);
    const end = resolvePresetDate(raw[1] as Date | string);
    const range = start && end ? ([start, end] as const) : null;
    // The row anchors a range preset on its start (the month brought into view).
    return { preset: { label: preset.label, value: start ?? '' }, range };
  }
  return { preset: { label: preset.label, value: preset.value as DatePreset['value'] }, range: null };
}

/**
 * A form field that opens a calendar in a sheet (or, with
 * `dropdownType="popover"`, a dropdown on desktop web). The field is a button
 * announcing its label and value; the calendar stays navigable cell by cell
 * (nothing collapses it into one accessibility element).
 */
export const DatePickerInput = factory<{ props: DatePickerInputProps; ref: DatePickerInputHandle }>(
  function DatePickerInput(props, ref) {
    const {
      value,
      defaultValue,
      onChange,
      type = 'single',
      calendarProps,
      withNativeLevelSelect,
      yearsSelectRange,
      placeholder = 'Pick date',
      displayFormat = 'MMMM d, yyyy',
      clearable = false,
      dropdownType = 'modal',
      applyOnSubmit = false,
      applyLabel,
      cancelLabel,
      valueDisplay = 'text',
      maxDisplayedValues,
      presets,
      closeDropdownOnPresetSelect = false,
      closeOnSelect,
      modalTitle,
      onOpen,
      onClose,
      styles,
      ...fieldProps
    } = props;
    const slots = useSlotStyles<DatePickerInputStylesNames, DatePickerInputProps>('DatePickerInput', styles, props);

    const {
      level: calendarLevel,
      defaultLevel: calendarDefaultLevel,
      onLevelChange: calendarOnLevelChange,
      date: calendarDate,
      defaultDate: calendarDefaultDate,
      onDateChange: calendarOnDateChange,
      numberOfMonths = 1,
      locale = 'en-US',
      ...calendarRest
    } = calendarProps ?? {};

    const theme = useTheme();
    const shouldCloseOnSelect = closeOnSelect ?? type === 'single';
    const onChangeLatest = useLatestCallback(onChange);

    const [selectedValue, setValue] = useControllableState<CalendarValue>({
      value,
      defaultValue: defaultValue ?? null,
      finalValue: null,
      onChange: (next: CalendarValue) => onChangeLatest(next ?? null),
    });
    const currentValue: CalendarValue = selectedValue ?? null;

    const [opened, setOpened] = useState(false);

    // `applyOnSubmit`: a sheet / modal edits a draft that Apply commits.
    const kind = useDropdownKind(dropdownType);
    const draft = usePickerDraft<CalendarValue>({
      value: currentValue,
      onCommit: setValue,
      enabled: applyOnSubmit && kind !== 'popover',
      opened,
    });
    const panelValue = draft.value;
    const setPanelValue = draft.setValue;

    const open = useCallback(() => {
      setOpened(true);
      onOpen?.();
    }, [onOpen]);

    const close = useCallback(() => {
      setOpened(false);
      onClose?.();
    }, [onClose]);

    const formatDate = useCallback(
      (date: Date) => dateUtils.formatDate(date, displayFormat || 'MMMM d, yyyy', locale),
      [displayFormat, locale]
    );

    const formatValue = useCallback(
      (target: CalendarValue): string => {
        if (!target) return '';
        if (target instanceof Date) return formatDate(target);
        if (type === 'multiple') {
          return (target as Date[]).filter((item): item is Date => item instanceof Date).map(formatDate).join(', ');
        }
        if (type === 'range') {
          const [start, end] = target as [Date | null, Date | null];
          if (start && end) return `${formatDate(start)} – ${formatDate(end)}`;
          if (start) return formatDate(start);
          if (end) return formatDate(end);
        }
        return '';
      },
      [type, formatDate]
    );

    const displayValue = useMemo(() => formatValue(currentValue), [formatValue, currentValue]);

    const emptyValue = useCallback((): CalendarValue => {
      if (type === 'multiple') return [];
      if (type === 'range') return [null, null];
      return null;
    }, [type]);

    const drafting = draft.drafting;
    const handleValueChange = useCallback(
      (next: CalendarValue) => {
        setPanelValue(next);
        // A draft waits for Apply.
        if (!shouldCloseOnSelect || drafting) return;
        if (type === 'single' && next instanceof Date) close();
        else if (type === 'range' && Array.isArray(next) && next[0] instanceof Date && next[1] instanceof Date) close();
      },
      [setPanelValue, shouldCloseOnSelect, drafting, type, close]
    );

    const clearValue = useCallback(() => setValue(emptyValue()), [setValue, emptyValue]);

    const panelDisplay = formatValue(panelValue);
    const summary = useMemo(() => {
      if (type === 'multiple' && Array.isArray(panelValue)) {
        const count = panelValue.filter((item) => item instanceof Date).length;
        return `${count} date${count === 1 ? '' : 's'} selected`;
      }
      if (type === 'range') return panelDisplay || 'Select dates';
      return undefined;
    }, [type, panelValue, panelDisplay]);

    // `valueDisplay="pills"`: one removable pill per selected date.
    const pills = useMemo<PickerPill[] | undefined>(() => {
      if (valueDisplay !== 'pills' || type !== 'multiple') return undefined;
      const dates = collectDates(currentValue);
      return dates.map((date) => ({
        key: String(date.getTime()),
        label: formatDate(date),
        onRemove: () => setValue(dates.filter((item) => item !== date)),
      }));
    }, [valueDisplay, type, currentValue, formatDate, setValue]);

    const resolvedPresets = useMemo(() => presets?.map(resolvePreset), [presets]);
    const presetRow = useMemo(() => resolvedPresets?.map((item) => item.preset), [resolvedPresets]);

    const handlePresetSelect = (date: Date, preset: DatePreset) => {
      const range = resolvedPresets?.find((item) => item.preset === preset)?.range ?? null;
      let next: CalendarValue;
      if (type === 'range') {
        next = range ? [range[0], range[1]] : [date, null];
      } else if (type === 'multiple') {
        const dates = collectDates(panelValue);
        next = dates.some((item) => dateUtils.isSameDay(item, date))
          ? dates.filter((item) => !dateUtils.isSameDay(item, date))
          : [...dates, date];
      } else {
        next = date;
      }
      // Closing on a preset commits it, draft or not; otherwise it fills the panel in.
      if (closeDropdownOnPresetSelect) {
        draft.commit(next);
        close();
      } else {
        setPanelValue(next);
      }
    };

    // The panel mounts each time it opens, so the calendar starts on the
    // selected date (or the caller's date / level).
    const initialDate = calendarDefaultDate ?? extractFirstDate(currentValue) ?? new Date();
    const initialLevel: CalendarLevel = calendarDefaultLevel ?? 'month';

    // The calendar keeps its grid width, so the sheet hugs it; a fixed width
    // leaves the grid floating in empty space on phones. A `fullWidth`
    // calendar stretches to whatever it gets.
    const panelWidth = calendarRest.fullWidth
      ? numberOfMonths > 1 ? Math.min(700, 380 * numberOfMonths + 40) : 400
      : getSheetWidthFor(theme, getCalendarWidth(theme, calendarRest.size, calendarRest.withCellSpacing, numberOfMonths));

    const withActions = type === 'multiple' || type === 'range';
    const panel = (
      <>
        <View style={PANEL_CENTER}>
          <CalendarWithPresets
            {...calendarRest}
            withNativeLevelSelect={withNativeLevelSelect ?? calendarRest.withNativeLevelSelect}
            yearsSelectRange={yearsSelectRange ?? calendarRest.yearsSelectRange}
            locale={locale}
            numberOfMonths={numberOfMonths}
            date={calendarDate}
            defaultDate={initialDate}
            onDateChange={calendarOnDateChange}
            level={calendarLevel}
            defaultLevel={initialLevel}
            onLevelChange={calendarOnLevelChange}
            value={panelValue}
            onChange={handleValueChange}
            type={type}
            presets={presetRow}
            presetValue={type === 'single' && panelValue instanceof Date ? panelValue : null}
            onPresetSelect={handlePresetSelect}
          />
        </View>
        {drafting ? (
          <PickerActions
            summary={summary}
            onClear={withActions ? () => setPanelValue(emptyValue()) : undefined}
            onCancel={close}
            cancelLabel={cancelLabel}
            onDone={() => {
              draft.apply();
              close();
            }}
            doneLabel={applyLabel}
          />
        ) : withActions ? (
          <PickerActions summary={summary} onClear={clearValue} onDone={close} />
        ) : null}
      </>
    );

    return (
      <PickerField
        {...fieldProps}
        styles={slots}
        handleRef={ref}
        placeholder={placeholder}
        clearable={clearable}
        displayValue={displayValue}
        hasValue={displayValue !== ''}
        opened={opened}
        onOpenRequest={open}
        onCloseRequest={close}
        onClearValue={clearValue}
        dropdownType={dropdownType}
        panelTitle={modalTitle ?? DEFAULT_TITLES[type]}
        panelWidth={panelWidth}
        pills={pills}
        maxDisplayedValues={maxDisplayedValues}
        icon="calendar"
      >
        {panel}
      </PickerField>
    );
  },
  { displayName: 'DatePickerInput' }
);
