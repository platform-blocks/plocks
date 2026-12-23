import type { FieldHandle, StylesApiProps } from '@plocks/ui';
import type {
  CalendarProps as CoreCalendarProps,
  CalendarType,
  CalendarValue,
  CalendarLevel,
} from '../Calendar/types';
import type { CalendarLevelSelectProps } from '../DatePicker/types';
import type { DatePreset } from '../Calendar/DatePresets';
import type { PickerDropdownProps } from './dropdownType';
import type { PickerFieldBaseProps, PickerFieldStylesNames } from './PickerField';

/**
 * A quick-pick for DatePickerInput: a date, or for `type="range"` a
 * `[start, end]` pair (each a `Date` or date string, or a function returning
 * the pair).
 */
export interface DatePickerPreset {
  /** Text of the preset button (also its accessible name). */
  label: string;
  /** The date (or, for a range, `[start, end]`) the preset picks. */
  value: DatePreset['value'] | readonly [Date | string, Date | string] | (() => readonly [Date, Date]);
}

/**
 * Named parts of a DatePickerInput, for the `styles` prop and
 * `theme.components.DatePickerInput.styles`.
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
export type DatePickerInputStylesNames = PickerFieldStylesNames;

/**
 * A form field that opens a calendar. Extends the shared field props (label,
 * description, error, helperText, required, disabled, readOnly, size, radius,
 * variant, …) plus placeholder / clearable / sections.
 */
export interface DatePickerInputProps
  extends PickerFieldBaseProps,
    CalendarLevelSelectProps,
    PickerDropdownProps,
    StylesApiProps<DatePickerInputStylesNames, DatePickerInputProps> {
  /** Selected value; type depends on `type` prop */
  value?: CalendarValue;
  /** Initial value for uncontrolled usage */
  defaultValue?: CalendarValue;
  /** Called when value changes */
  onChange?: (value: CalendarValue) => void;
  /** Selection behavior */
  type?: CalendarType;
  /** Pass-through customization for underlying Calendar */
  calendarProps?: Partial<CoreCalendarProps>;
  /** Format string for displaying value in the input (tokens: yyyy, yy, MMMM, MMM, MM, M, dd, d). */
  displayFormat?: string;
  /**
   * How selected dates show in the field when `type="multiple"`: `'text'`
   * joins them with commas; `'pills'` draws each as a removable pill.
   * @default 'text'
   */
  valueDisplay?: 'text' | 'pills';
  /** With `valueDisplay="pills"`: pills shown before the rest collapse into "+N". @default Infinity */
  maxDisplayedValues?: number;
  /**
   * Quick-pick dates shown as buttons under the calendar. Picking one selects
   * it (adds / removes it for `type="multiple"`, sets the whole range for
   * `type="range"` when the preset is a `[start, end]` pair) and brings its
   * month into view; the preset matching the value shows as pressed.
   */
  presets?: readonly DatePickerPreset[];
  /** Close the picker when a preset is picked. @default false */
  closeDropdownOnPresetSelect?: boolean;
  /** Close the picker after a selection completes. @default true for `single` */
  closeOnSelect?: boolean;
  /** Title of the picker sheet / name of the popover. Defaults by `type` ("Select date", …). */
  modalTitle?: string;
  /** Called when the picker opens. */
  onOpen?: () => void;
  /** Called when the picker closes. */
  onClose?: () => void;
}

/** Ref of DatePickerInput: focus / blur the field, clear the value. */
export type DatePickerInputHandle = FieldHandle;

export type { CalendarType, CalendarValue, CalendarLevel };
