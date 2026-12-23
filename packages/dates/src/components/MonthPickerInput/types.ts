import type { FieldHandle, StylesApiProps } from '@plocks/ui';
import type { PickerDropdownProps } from '../DatePickerInput/dropdownType';
import type { PickerFieldBaseProps, PickerFieldStylesNames } from '../DatePickerInput/PickerField';
import type { MonthPickerProps } from '../MonthPicker/types';

/**
 * Named parts of a MonthPickerInput, for the `styles` prop and
 * `theme.components.MonthPickerInput.styles`.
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
export type MonthPickerInputStylesNames = PickerFieldStylesNames;

/**
 * A form field that opens a month grid. Extends the shared field props (label,
 * description, error, helperText, required, disabled, readOnly, size, radius,
 * variant, …) plus placeholder / clearable / sections.
 */
export interface MonthPickerInputProps
  extends PickerFieldBaseProps,
    PickerDropdownProps,
    StylesApiProps<MonthPickerInputStylesNames, MonthPickerInputProps> {
  /** Controlled value for the selected month */
  value?: Date | null;
  /** Default month when uncontrolled */
  defaultValue?: Date | null;
  /** Called when the month selection changes */
  onChange?: (value: Date | null) => void;
  /** Locale used for formatting the input value */
  locale?: string;
  /** Intl format options for rendering the selected month */
  formatOptions?: Intl.DateTimeFormatOptions;
  /** Custom formatter for the input value; overrides locale/formatOptions */
  formatValue?: (value: Date) => string;
  /** Close the picker after selecting a month */
  closeOnSelect?: boolean;
  /** Replace the year title with a year select (web; see MonthPicker). */
  withNativeLevelSelect?: boolean;
  /** Inclusive `[from, to]` years of the year select (see MonthPicker). */
  yearsSelectRange?: [number, number];
  /** Additional props forwarded to MonthPicker (except value) */
  monthPickerProps?: Partial<Omit<MonthPickerProps, 'value'>>;
  /** Title of the picker sheet / name of the popover. */
  modalTitle?: string;
  /** Called when the picker opens */
  onOpen?: () => void;
  /** Called when the picker closes */
  onClose?: () => void;
}

/** Ref of MonthPickerInput: focus / blur the field, clear the value. */
export type MonthPickerInputHandle = FieldHandle;
