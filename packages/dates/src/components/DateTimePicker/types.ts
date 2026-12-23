import type { BaseProps, FieldHandle, SizeValue, StylesApiProps } from '@plocks/ui';
import type { DatePreset } from '../Calendar/DatePresets';
import type { CalendarProps } from '../Calendar/types';
import type { PickerDropdownProps } from '../DatePickerInput/dropdownType';
import type { PickerFieldBaseProps, PickerFieldStylesNames } from '../DatePickerInput/PickerField';
import type { TimePickerProps } from '../TimePicker/types';

/** Calendar props a date + time picker lets through (it owns the value and the limits). */
export type DateTimeCalendarProps = Partial<
  Omit<CalendarProps, 'value' | 'onChange' | 'type' | 'minDate' | 'maxDate' | 'numberOfMonths'>
>;

/** Wheel sizing forwarded to the time panel. */
export type DateTimeTimePickerProps = Partial<Pick<TimePickerProps, 'columnWidth' | 'columnHeight'>>;

/** What the date + time panel and the input built on it share. */
export interface DateTimePanelProps {
  /** Show a seconds wheel (and seconds in the default `valueFormat`). @default false */
  withSeconds?: boolean;
  /** 12-hour wheels with an AM/PM column, or 24-hour. @default 24 */
  timeFormat?: 12 | 24;
  /** Step of the minute wheel. @default 1 */
  minuteStep?: number;
  /** Step of the second wheel. @default 1 */
  secondStep?: number;
  /** Earliest selectable moment: earlier days are disabled and an earlier time is raised to it. */
  minDate?: Date;
  /** Latest selectable moment: later days are disabled and a later time is lowered to it. */
  maxDate?: Date;
  /**
   * Quick picks shown as buttons under the calendar. Each has a `label` and a
   * `value`: a `Date`, a date string (`'2026-03-10T09:30'`), or a function
   * returning a `Date` (`() => new Date()` for "Now"). Picking one sets date
   * and time together and brings its month into view.
   */
  presets?: readonly DatePreset[];
  /** Locale of month / weekday names and day labels. @default 'en-US' */
  locale?: string;
  /** Size of the calendar. @default 'md' */
  size?: SizeValue;
  /** Extra props for the calendar (first day of week, excluded dates, level selects, …). */
  calendarProps?: DateTimeCalendarProps;
  /** Width / height of the time wheels. */
  timePickerProps?: DateTimeTimePickerProps;
}

/**
 * The date + time panel on its own: a calendar beside (or, when narrow, above)
 * hour / minute wheels, with no field and no dialog.
 */
export interface InlineDateTimePickerProps extends BaseProps, DateTimePanelProps {
  /** Controlled value; `null` is "nothing picked". */
  value?: Date | null;
  /** Initial value when uncontrolled. */
  defaultValue?: Date | null;
  /** Called with the new date-time on every day, wheel or preset pick. */
  onChange?: (value: Date) => void;
  /** Called after `onChange` when the pick came from a preset. */
  onPresetSelect?: (value: Date, preset: DatePreset) => void;
  /** Dim the panel and ignore input. @default false */
  disabled?: boolean;
  /** Accessible name of the panel (a `group`). @default 'Date and time' */
  accessibilityLabel?: string;
}

/**
 * Named parts of a DateTimePicker, for the `styles` prop and
 * `theme.components.DateTimePicker.styles`.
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
export type DateTimePickerStylesNames = PickerFieldStylesNames;

/**
 * A form field that picks a date and a time in one panel. Extends the shared
 * field props (label, description, error, helperText, success, required,
 * disabled, readOnly, size, radius, variant, …) plus placeholder / clearable /
 * sections.
 */
export interface DateTimePickerProps
  extends PickerFieldBaseProps,
    Omit<DateTimePanelProps, 'size'>,
    Omit<PickerDropdownProps, 'applyOnSubmit' | 'applyLabel'>,
    StylesApiProps<DateTimePickerStylesNames, DateTimePickerProps> {
  /** Controlled value. */
  value?: Date | null;
  /** Initial value when uncontrolled. */
  defaultValue?: Date | null;
  /** Called when the value changes (`null` when cleared). */
  onChange?: (value: Date | null) => void;
  /**
   * How the value reads in the field. Tokens: `yyyy` `yy`, `MMMM` `MMM` `MM`
   * `M`, `dd` `d`, `HH` `H` (24-hour), `hh` `h` (12-hour), `mm`, `ss`, `A` /
   * `a` (AM/PM); text in `[brackets]` is literal.
   * @default 'MMM d, yyyy HH:mm' (with `:ss` / `hh:mm A` per `withSeconds` / `timeFormat`)
   */
  valueFormat?: string;
  /**
   * Hold the selection as a draft while the panel is a sheet or modal: the
   * value changes when the submit button is pressed, and dismissing the panel
   * discards the draft. `false` (and any popover) changes the value on every
   * pick.
   * @default true
   */
  applyOnSubmit?: boolean;
  /** Label of the button that confirms the panel. @default 'Apply' (`'Done'` when nothing is drafted) */
  submitButtonLabel?: string;
  /** Close the panel when a preset is picked, committing it. @default false */
  closeDropdownOnPresetSelect?: boolean;
  /** Title of the panel sheet / name of the popover. @default 'Select date and time' */
  modalTitle?: string;
  /** Called when the panel opens. */
  onOpen?: () => void;
  /** Called when the panel closes. */
  onClose?: () => void;
}

/** Ref of DateTimePicker: focus / blur the field, clear the value. */
export type DateTimePickerHandle = FieldHandle;

export type { DatePreset };
