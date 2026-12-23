import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import type { SpacingProps } from '../../core/utils/spacing';

export interface ColorWheelProps extends SpacingProps {
  /** Controlled hue in degrees, `0`–`360` (0 is red, at 12 o'clock; values grow clockwise). */
  value?: number;
  /**
   * Initial hue while uncontrolled.
   * @default 0
   */
  defaultValue?: number;
  /** Called with every new hue while dragging or using the keyboard. */
  onChange?: (hue: number) => void;
  /** Called when a drag is released and after each keyboard step. */
  onChangeEnd?: (hue: number) => void;

  /**
   * Outer diameter in px.
   * @default 200
   */
  size?: number;
  /**
   * Ring thickness in px.
   * @default 24
   */
  thickness?: number;
  /**
   * Thumb diameter in px. Defaults to the ring thickness plus 8.
   */
  thumbSize?: number;
  /**
   * Show the thumb that marks the selected hue.
   * @default true
   */
  withThumb?: boolean;

  /**
   * Custom ring stops, spaced evenly clockwise from 12 o'clock and blended into
   * each other. Any color the platform understands. Defaults to the full hue
   * spectrum at `saturation` / `lightness`.
   */
  colors?: string[];
  /**
   * Saturation of the default hue ring, `0`–`100`.
   * @default 100
   */
  saturation?: number;
  /**
   * Lightness of the default hue ring, `0`–`100`.
   * @default 50
   */
  lightness?: number;

  /**
   * Arrow-key step in degrees. Dragging snaps to it too.
   * @default 1
   */
  step?: number;
  /**
   * Shift+arrow and PageUp / PageDown step in degrees.
   * @default 30
   */
  largeStep?: number;

  /**
   * Disable dragging and keyboard control.
   * @default false
   */
  disabled?: boolean;

  /** Rendered in the center of the ring (a swatch, a readout…). */
  children?: ReactNode;

  /**
   * Accessible name of the wheel.
   * @default 'Hue'
   */
  accessibilityLabel?: string;
  /** Accessible name of the wheel (alias of `accessibilityLabel`). */
  'aria-label'?: string;
  /** Spoken value for a hue. Defaults to the rounded angle, e.g. `"210°"`. */
  valueText?: (hue: number) => string;

  /** Style for the root container. */
  style?: StyleProp<ViewStyle>;
  testID?: string;
}
