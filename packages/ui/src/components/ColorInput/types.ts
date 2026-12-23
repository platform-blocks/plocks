import type { ViewStyle, StyleProp } from 'react-native';

import type { PlacementType } from '../../core/utils/positioning-enhanced';
import type { StylesApiProps } from '../../core/theme/slotStyles';
import type { FieldStylesNames } from '../_internal/Field/Field';
import type { FieldBaseProps, TextFieldBaseProps } from '../_internal/Field/fieldProps';

/**
 * Named parts of a ColorInput, for the `styles` prop and
 * `theme.components.ColorInput.styles`.
 *
 * - `root` — the outer wrapper (label, frame and messages)
 * - `label` — the label text
 * - `description` — the description text under the label
 * - `error` — the error message text
 * - `helperText` — the helper (or success) message text
 * - `frame` — the bordered box around the preview, hex text and buttons
 * - `input` — the editable hex text
 * - `startSection` — wrapper around `startSection`
 * - `endSection` — wrapper around `endSection`
 * - `preview` — the color preview square
 * - `dropdown` — the floating swatch palette
 */
export type ColorInputStylesNames =
  | FieldStylesNames
  | 'frame'
  | 'input'
  | 'startSection'
  | 'endSection'
  | 'preview'
  | 'dropdown';

export interface ColorInputProps
  extends FieldBaseProps<ViewStyle>,
    StylesApiProps<ColorInputStylesNames, ColorInputProps>,
    Pick<
      TextFieldBaseProps,
      'placeholder' | 'placeholderTextColor' | 'clearable' | 'clearButtonLabel' | 'onClear' | 'startSection' | 'endSection'
    > {
  /** Current color value in hex format (e.g., "#ff0000") */
  value?: string;

  /** Default color value for uncontrolled usage */
  defaultValue?: string;

  /**
   * Called with the new color: a complete hex while typing, the normalized
   * `#RRGGBB` form on blur / submit / swatch selection, and `''` when cleared.
   */
  onChange?: (color: string) => void;

  /** Whether to show the color preview */
  showPreview?: boolean;

  /** Whether to show the hex input */
  showInput?: boolean;

  /** Predefined color swatches to show */
  swatches?: string[];

  /** Readable names for the swatches, keyed by color (e.g. `{ '#FF6B6B': 'Coral' }`). Defaults to the color string. */
  swatchLabels?: Record<string, string>;

  /** Whether to show the swatch dropdown (and its toggle button) */
  withSwatches?: boolean;

  /**
   * Fixed number of swatches per row. The anchored dropdown is then sized to
   * the grid (never narrower than the field with `dropdownFullWidth`). Without
   * it the swatches wrap to the dropdown's width.
   * @default undefined (as many as fit)
   */
  swatchesPerRow?: number;

  /**
   * Size the anchored dropdown exactly to the field's width (the swatch grid
   * fills it) instead of at least 320px. `fullWidth` stretches the field itself.
   * @default false
   */
  dropdownFullWidth?: boolean;

  // Positioning props - matching AutoComplete's positioning API
  /** Dropdown placement */
  placement?: PlacementType;

  /** Whether to flip placement when no space */
  flip?: boolean;

  /** Whether to shift position to stay in viewport */
  shift?: boolean;

  /** Minimum distance between the dropdown and the viewport edges, in pixels */
  boundary?: number;

  /** Offset from anchor element in pixels */
  offset?: number;

  /** Whether to automatically reposition on resize/scroll */
  autoReposition?: boolean;

  /** Fallback placements to try */
  fallbackPlacements?: PlacementType[];

  /** Whether dropdown should avoid the on-screen keyboard when visible */
  keyboardAvoidance?: boolean;

  /** Custom style for the preview */
  previewStyle?: StyleProp<ViewStyle>;

  /** Custom style for the input box (the bordered frame around preview, hex text and buttons) */
  inputStyle?: StyleProp<ViewStyle>;
}
