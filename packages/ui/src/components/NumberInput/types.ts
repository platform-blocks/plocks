import type { TextInputProps as RNTextInputProps } from 'react-native';
import type { TextFieldBaseProps } from '../_internal/Field/fieldProps';
import type { StylesApiProps } from '../../core/theme/slotStyles';
import type { ExtendedTextInputProps, InputStylesNames } from '../Input/types';
import type { NumberFormat, ThousandsGroupStyle } from './numberFormat';

/**
 * Named parts of a NumberInput, for the `styles` prop and
 * `theme.components.NumberInput.styles`. It renders an `Input`, so
 * `theme.components.Input.styles` applies underneath.
 *
 * - `root` — the outer wrapper (label, frame and messages)
 * - `label` — the label text
 * - `description` — the description text under the label
 * - `error` — the error message text
 * - `helperText` — the helper (or success) message text
 * - `frame` — the bordered box around the text input and its sections
 * - `input` — the editable text
 * - `startSection` — wrapper around the start section (and the − side button)
 * - `endSection` — wrapper around the end section (and the step controls)
 * - `controls` — the stacked up / down column (`withControls`)
 * - `control` — each step button (stacked or side)
 */
export type NumberInputStylesNames = InputStylesNames | 'controls' | 'control';

export interface NumberInputProps
  extends Omit<TextFieldBaseProps, 'value' | 'defaultValue' | 'onChangeText'>,
    StylesApiProps<NumberInputStylesNames, NumberInputProps> {
  /** Id of the TextInput; label/error ids derive from it. Generated when omitted. */
  id?: string;

  /**
   * Controlled value. Passing the prop at all (even `undefined`, meaning
   * "empty") makes the field controlled; omit it and use `defaultValue` for an
   * uncontrolled field.
   */
  value?: number;

  /** Initial value while uncontrolled. */
  defaultValue?: number;

  /** Called with the new number, or `undefined` when the field is cleared. */
  onChange?: (value: number | undefined) => void;

  /** Allow decimal values */
  allowDecimal?: boolean;

  /** Allow negative values */
  allowNegative?: boolean;

  /** Allow leading zeros while editing */
  allowLeadingZeros?: boolean;

  /** Additional characters that should be treated as decimal separators */
  allowedDecimalSeparators?: string[];

  /** Decimal separator character */
  decimalSeparator?: string;

  /** Maximum number of digits after the decimal point */
  decimalScale?: number;

  /** When true, pads the decimal part with trailing zeros to match decimalScale */
  fixedDecimalScale?: boolean;
  
  /** Minimum value */
  min?: number;
  
  /** Maximum value */
  max?: number;
  
  /** Step increment */
  step?: number;

  /** Multiplier applied to the step when using modifier keys */
  shiftMultiplier?: number;

  /**
   * Coarse step: Shift + ArrowUp / ArrowDown (or Shift while pressing a step
   * button) and, on web, PageUp / PageDown.
   * @default step * shiftMultiplier (10 * step)
   */
  largeStep?: number;

  /**
   * Fine step: Alt (Option) + ArrowUp / ArrowDown, or Alt while pressing a step
   * button. Usually `step / 10`. Without it Alt steps by `step`.
   * @default undefined
   */
  smallStep?: number;
  
  /** Number of decimal places */
  precision?: number;

  /** Thousand separator character or boolean to enable default separator */
  thousandSeparator?: string | boolean;

  /** Thousand grouping strategy */
  thousandsGroupStyle?: ThousandsGroupStyle;

  /** Prefix string appended before the value when displayed */
  prefix?: string;

  /** Suffix string appended after the value when displayed */
  suffix?: string;
  
  /** Number format */
  format?: NumberFormat;
  
  /** Currency code for currency format */
  currency?: string;

  /** Optional guard executed before value is committed */
  isAllowed?: (values: { floatValue?: number; formattedValue: string; value: string }) => boolean;

  /** Value applied when stepping from an empty state */
  startValue?: number;

  /** Delay before step-hold behaviour kicks in (ms) */
  stepHoldDelay?: number;

  /** Interval or function controlling step-hold cadence */
  stepHoldInterval?: number | ((stepCount: number) => number);

  /** ArrowUp / ArrowDown step the value (Shift: `largeStep`, Alt: `smallStep`; web PageUp / PageDown: `largeStep`). Default true. */
  withKeyboardEvents?: boolean;
  
  /** Show increment/decrement buttons */
  withControls?: boolean;

  /** Render horizontal decrement/increment buttons flanking the input */
  withSideButtons?: boolean;

  /**
   * Where the `withControls` step buttons sit: `'right'` stacks them at the end
   * of the field; `'sides'` puts − at the start and + at the end, sized for
   * touch (and so shown on native regardless of `hideControlsOnMobile`).
   * @default 'right'
   */
  controlsPosition?: 'right' | 'sides';
  
  /** Whether to hide step controls on mobile */
  hideControlsOnMobile?: boolean;

  /** Enable press-drag gesture to adjust value */
  withDragGesture?: boolean;

  /** Axis that determines how drag gestures adjust the value */
  dragAxis?: 'horizontal' | 'vertical';

  /** Pixel distance required to trigger a single step while dragging */
  dragStepDistance?: number;

  /** Multiplier applied to the configured step while dragging */
  dragStepMultiplier?: number;

  /** Callback fired when the drag gesture activation state changes */
  onDragStateChange?: (isDragging: boolean) => void;
  
  /** Custom formatter function */
  formatter?: (value: number) => string;
  
  /** Custom parser function */
  parser?: (value: string) => number;
  
  /** Clamp value to min/max bounds */
  clampBehavior?: 'strict' | 'blur' | 'none';
  
  /** Allow empty value */
  allowEmpty?: boolean;
  
  /** Additional TextInput props */
  textInputProps?: ExtendedTextInputProps;

  // --- Native TextInput passthrough props ---

  /** Text auto-capitalization behavior */
  autoCapitalize?: RNTextInputProps['autoCapitalize'];

  /** Whether to enable auto-correct */
  autoCorrect?: boolean;

  /** Whether to auto-focus on mount */
  autoFocus?: boolean;

  /** Return key type for soft keyboard */
  returnKeyType?: RNTextInputProps['returnKeyType'];

  /** Whether to blur on submit */
  blurOnSubmit?: boolean;

  /** Select all text on focus */
  selectTextOnFocus?: boolean;

  /** iOS text content type for autofill */
  textContentType?: RNTextInputProps['textContentType'];

  /** Text alignment */
  textAlign?: RNTextInputProps['textAlign'];

  /** Whether spell check is enabled */
  spellCheck?: boolean;

  /** Input mode (modern alternative to keyboardType) */
  inputMode?: RNTextInputProps['inputMode'];

  /** Enter key hint */
  enterKeyHint?: RNTextInputProps['enterKeyHint'];

  /** Color of the text selection handles and highlight */
  selectionColor?: string;

  /** Whether to show the soft keyboard on focus */
  showSoftInputOnFocus?: boolean;

  /** Passthrough to the TextInput. Prefer `readOnly`; `editable={false}` behaves the same. */
  editable?: boolean;

  /** Accessible names of the step buttons. */
  incrementLabel?: string;
  decrementLabel?: string;
}

export interface NumberInputStyleProps {
  error?: boolean;
  disabled?: boolean;
  focused?: boolean;
  size: string;
  withControls?: boolean;
}
