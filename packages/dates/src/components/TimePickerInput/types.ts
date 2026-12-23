import type { FieldHandle, StylesApiProps } from '@plocks/ui';
import type { PickerDropdownProps } from '../DatePickerInput/dropdownType';
import type { PickerFieldBaseProps, PickerFieldStylesNames } from '../DatePickerInput/PickerField';
import type { TimePickerPresets, TimePickerProps, TimePickerValue } from '../TimePicker/types';

/** Panel behavior forwarded verbatim to the inline `<TimePicker/>` in the sheet. */
type ForwardedPanelProps = Pick<
  TimePickerProps,
  'format' | 'withSeconds' | 'minuteStep' | 'secondStep' | 'columnWidth'
>;

/**
 * Named parts of a TimePickerInput, for the `styles` prop and
 * `theme.components.TimePickerInput.styles`.
 *
 * - `root` — the outer wrapper (label, frame and messages)
 * - `label` — the label text
 * - `description` — the description text under the label
 * - `error` — the error message text
 * - `helperText` — the helper (or success) message text
 * - `frame` — the bordered box
 * - `input` — the editable time (the value text without `allowInput`)
 * - `startSection` — wrapper around `startSection`
 * - `endSection` — wrapper around the clock button / icon
 * - `dropdown` — the anchored popover surface (`dropdownType="popover"`)
 */
export type TimePickerInputStylesNames = Exclude<PickerFieldStylesNames, 'pills' | 'pill'>;

/**
 * A time field: type a time (`allowInput`, default) or pick it from the time
 * panel opened by the clock button. Extends the shared field props (label,
 * description, error, helperText, required, disabled, readOnly, size, radius,
 * variant, …).
 */
export interface TimePickerInputProps
  extends PickerFieldBaseProps,
    ForwardedPanelProps,
    PickerDropdownProps,
    StylesApiProps<TimePickerInputStylesNames, TimePickerInputProps> {
  value?: TimePickerValue | null;
  defaultValue?: TimePickerValue | null;
  /** Emits `null` when the field is cleared, which the inline panel never does. */
  onChange?: (next: TimePickerValue | null) => void;
  /** Allow typing a time directly into the field (`hh:mm`, `hh:mm:ss`, optional AM/PM). @default true */
  allowInput?: boolean;
  /** Width of the sheet holding the panel. */
  panelWidth?: number;
  /** Called when the panel opens. */
  onOpen?: () => void;
  /** Called when the panel closes. */
  onClose?: () => void;
  /** Title of the panel sheet. @default 'Select time' */
  title?: string;
  /** Close the panel as soon as the last column is picked, hiding the Done button. */
  autoClose?: boolean;
  /** Accessible label of the button that opens the panel. @default 'Choose time' */
  pickerButtonLabel?: string;
  /**
   * Preset times shown as buttons under the panel's columns: 24-hour `HH:mm` /
   * `HH:mm:ss` strings, or `{ label, values }[]` groups. Picking one sets the
   * value (seconds kept only with `withSeconds`); the matching preset shows as
   * pressed.
   */
  presets?: TimePickerPresets;
  /** Close the panel when a preset is picked. @default false */
  closeDropdownOnPresetSelect?: boolean;
}

/** Ref of TimePickerInput: focus / blur the field, clear the value. */
export type TimePickerInputHandle = FieldHandle;

export type { TimePickerValue };
