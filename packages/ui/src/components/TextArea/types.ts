import type { ReactNode } from 'react';
import type { TextInputProps as RNTextInputProps } from 'react-native';
import type { StylesApiProps } from '../../core/theme/slotStyles';
import type { FieldStylesNames } from '../_internal/Field/Field';
import type { TextFieldBaseProps } from '../_internal/Field/fieldProps';
import type { ExtendedTextInputProps } from '../Input/types';

/**
 * Named parts of a TextArea, for the `styles` prop and
 * `theme.components.TextArea.styles`.
 *
 * - `root` — the outer wrapper (label, frame and messages)
 * - `label` — the label text
 * - `description` — the description text under the label
 * - `error` — the error message text
 * - `helperText` — the helper (or success) message text
 * - `frame` — the bordered box around the text and its sections
 * - `input` — the editable text
 * - `startSection` — wrapper around `startSection`
 * - `endSection` — wrapper around `endSection`
 * - `bottomSection` — wrapper around `bottomSection`
 * - `counter` — the `count/maxLength` text
 */
export type TextAreaStylesNames =
  | FieldStylesNames
  | 'frame'
  | 'input'
  | 'startSection'
  | 'endSection'
  | 'bottomSection'
  | 'counter';

export interface TextAreaProps
  extends Omit<TextFieldBaseProps, 'onEnter' | 'debounceMs'>,
    StylesApiProps<TextAreaStylesNames, TextAreaProps> {
  /** Id of the TextInput; label/error ids derive from it. Generated when omitted. */
  id?: string;

  /** Number of visible text rows (default 3). */
  rows?: number;

  /** Minimum number of rows while `autoResize` is on. */
  minRows?: number;

  /** Maximum number of rows while `autoResize` is on (then it scrolls). */
  maxRows?: number;

  /** Grow and shrink with the content, between `minRows` and `maxRows`. */
  autoResize?: boolean;

  /** Character limit */
  maxLength?: number;

  /** Show a `count/maxLength` counter under the field (needs `maxLength`). */
  showCharCounter?: boolean;

  /**
   * Content inside the field frame, under the text: a character counter, a
   * toolbar, attachments. Pressing its empty space focuses the text area.
   * @default undefined
   */
  bottomSection?: ReactNode;

  /**
   * `'auto'`: controls in `bottomSection` take presses and only its empty space
   * focuses the text area. `'none'`: the section is display-only and a press
   * anywhere on it focuses the text area.
   * @default 'auto'
   */
  bottomSectionPointerEvents?: 'none' | 'auto';

  /** Fixed height of the text box in px (overrides `rows`, and the fill from `flex`). Sizes the box, not the root. */
  h?: number;

  /**
   * Flex factor: the field fills its parent's height (in a column) and the text
   * box takes whatever the label and footer leave, instead of sizing to `rows`.
   */
  flex?: number;

  /** Force the focused look regardless of real focus (`false` keeps the ring off). */
  focused?: boolean;

  /** Whether the user may resize the field (web only; CSS `resize`). Default `'none'`. */
  resize?: 'none' | 'vertical' | 'horizontal' | 'both';

  /** Additional TextInput props. `onFocus` / `onBlur` here receive the native event. */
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

  /** Whether the text scrolls inside the field (defaults to `!autoResize`). */
  scrollEnabled?: boolean;
}
