import type { FieldHandle, StylesApiProps } from '@plocks/ui';
import type { PickerDropdownProps } from '../DatePickerInput/dropdownType';
import type { PickerFieldBaseProps, PickerFieldStylesNames } from '../DatePickerInput/PickerField';
import type { YearPickerProps } from '../YearPicker/types';

/**
 * Named parts of a YearPickerInput, for the `styles` prop and
 * `theme.components.YearPickerInput.styles`.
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
export type YearPickerInputStylesNames = PickerFieldStylesNames;

/**
 * A form field that opens a year grid. Extends the shared field props (label,
 * description, error, helperText, required, disabled, readOnly, size, radius,
 * variant, …) plus placeholder / clearable / sections.
 */
export interface YearPickerInputProps
  extends PickerFieldBaseProps,
    PickerDropdownProps,
    StylesApiProps<YearPickerInputStylesNames, YearPickerInputProps> {
  /** Controlled value for the selected year */
  value?: Date | null;
  /** Default year when uncontrolled */
  defaultValue?: Date | null;
  /** Called when the year selection changes */
  onChange?: (value: Date | null) => void;
  /** Custom formatter for the input value */
  formatValue?: (value: Date) => string;
  /** Close the picker after selecting a year */
  closeOnSelect?: boolean;
  /** Additional props forwarded to YearPicker (except value) */
  yearPickerProps?: Partial<Omit<YearPickerProps, 'value'>>;
  /** Title of the picker sheet / name of the popover. */
  modalTitle?: string;
  /** Called when the picker opens */
  onOpen?: () => void;
  /** Called when the picker closes */
  onClose?: () => void;
}

/** Ref of YearPickerInput: focus / blur the field, clear the value. */
export type YearPickerInputHandle = FieldHandle;
