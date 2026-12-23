import type React from 'react';
import type { ViewStyle } from 'react-native';

import type { RadiusInput } from '../../core/theme/tokens';
import type { BaseProps } from '../../core/types/base';
import type { UseTiltValues } from '../../hooks/useTilt/useTilt';

export interface TiltProps extends BaseProps<ViewStyle> {
  /** Rotation, in degrees, when the pointer is at an edge. @default 15 */
  maxRotate?: number;
  /** Distance of the viewer from the surface, in px. Smaller values exaggerate the 3D effect. @default 800 */
  perspective?: number;
  /** Scale of the surface while the pointer is over it (`1.05` grows it by 5%). @default 1 */
  scale?: number;
  /** Add a light reflection that moves with the tilt. Clips the content to the surface. @default false */
  withGlare?: boolean;
  /** Color of the glare. @default white */
  glareColor?: string;
  /** Opacity of the glare at full tilt, 0 to 1. @default 0.35 */
  glareOpacity?: number;
  /** Follow the pointer across the whole window instead of over the element (web; see `useTilt`). @default false */
  trackWindow?: boolean;
  /**
   * Also follow the device's orientation: `deviceorientation` on web, the
   * optional `expo-sensors` package on iOS and Android (pointer-only without it).
   * @default false
   */
  gyroscope?: boolean;
  /** Return to rest when the pointer leaves. @default true */
  reset?: boolean;
  /** Corner radius of the tilting surface (a theme token or px). Clips the content to it. */
  radius?: RadiusInput;
  /** Render flat and stop tracking. @default false */
  disabled?: boolean;
  /** Called with the normalized pointer position (`roll` and `tilt`, −1…1) on every change. */
  onTiltChange?: (values: UseTiltValues) => void;
  /** Style of the tilting surface (the root `style` goes on the static hit area around it). */
  surfaceStyle?: ViewStyle;
  /** The content that tilts. */
  children?: React.ReactNode;
}

export interface TiltLayerProps extends BaseProps<ViewStyle> {
  /**
   * How far the layer appears to float above the surface, in px. The layer
   * slides toward the pointer by `depth × sin(maxRotate)` at full tilt, which
   * is what a point that high above a rotating plane does. Negative values
   * sink it below the surface (it slides the other way).
   * @default 0
   */
  depth?: number;
  /**
   * Extra travel at full tilt, in px, on top of `depth`: one number for both
   * axes or `{ x, y }`. Negative values move against the pointer.
   * @default 0
   */
  shift?: number | { x?: number; y?: number };
  /** The layer's content. */
  children?: React.ReactNode;
}
