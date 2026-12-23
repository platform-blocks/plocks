import type React from 'react';
import type { LayoutChangeEvent, PressableProps, ViewStyle } from 'react-native';

import type { BorderRadiusProps } from '../../core/theme/radius';
import type { ShadowProps } from '../../core/theme/shadow';
import type { SizeValue } from '../../core/theme/sizes';
import type { StylesApiProps } from '../../core/theme/slotStyles';
import type { BaseProps, ColorProp, PassthroughAccessibilityProps } from '../../core/types/base';
import type { LayoutProps } from '../../core/utils/layout';
import type { TextProps } from '../Text';
import type { TooltipPropValue } from '../Tooltip';

export type ButtonVariant =
  | 'default'
  | 'filled'
  | 'light'
  | 'subtle'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'gradient'
  | 'link'
  | 'none';

/** Moved to `core/types/base`; re-exported here so both import paths work. */
export type { PassthroughAccessibilityProps };

/**
 * Accessibility props passed straight through to the Button's Pressable
 * (`role`, `aria-*`, `accessibilityActions`, …); the name and hint are
 * Button's own `accessibilityLabel` / `accessibilityHint` props.
 */
export type ButtonAccessibilityProps = Omit<PassthroughAccessibilityProps, 'accessibilityLabel' | 'accessibilityHint'>;

/**
 * Named parts of a Button, for the `styles` prop and `theme.components.Button.styles`.
 *
 * - `root` — the pressable (fill, border, padding, radius)
 * - `label` — the label text
 * - `startSection` — wrapper around `startSection`
 * - `endSection` — wrapper around `endSection`
 * - `loader` — the loader shown while `loading`
 */
export type ButtonStylesNames = 'root' | 'label' | 'startSection' | 'endSection' | 'loader';

export interface ButtonProps
  extends BaseProps<ViewStyle>,
    StylesApiProps<ButtonStylesNames, ButtonProps>,
    LayoutProps,
    BorderRadiusProps,
    ShadowProps,
    ButtonAccessibilityProps,
    Pick<PressableProps, 'hitSlop' | 'delayLongPress' | 'onFocus' | 'onBlur' | 'nativeID'> {
  /** Button text content - can be provided via title prop or children */
  title?: string;
  /** Button text content - alternative to title prop */
  children?: React.ReactNode;
  /** Called when the button is pressed */
  onPress?: () => void;
  /** Called when the button press starts (for immediate feedback) */
  onPressIn?: () => void;
  /** Called when the button press ends */
  onPressOut?: () => void;
  /** Called when the button is hovered (web/desktop only) */
  onHoverIn?: () => void;
  /** Called when the button is no longer hovered (web/desktop only) */
  onHoverOut?: () => void;
  /** Called when the button is long-pressed */
  onLongPress?: () => void;
  /** Called when the button layout is calculated */
  onLayout?: (event: LayoutChangeEvent) => void;
  /**
   * Button visual variant.
   *
   * `default` is a neutral button — a recessed fill with a visible border and
   * body text — so an unstyled `<Button>` never claims the accent color. A solid
   * primary fill is opt-in via `filled`. Passing a `color` without a `variant`
   * gives a `filled` button in that color, with readable text picked for it.
   *
   * `none` is the unstyled pressable: no fill, no visible border, no padding
   * and no fixed height, so the children you pass are the whole look (a pad,
   * a tile, a list row, a swatch). It keeps everything else a Button does —
   * the `button` role and accessible name, keyboard focus and the focus ring,
   * press/hover feedback, haptics, `disabled` / `loading`, `tooltip`,
   * `onLongPress` — so reach for it before a bare `Pressable` or a `Block`
   * with `onPress`. Element children render as they are, in a centered row;
   * text children get the label style (inheriting the color on web). `style`
   * sizes and shapes it.
   * @default 'default' ('filled' when `color` is set)
   */
  variant?: ButtonVariant;
  /**
   * Theme color the button is tinted with. A palette token (`primary`, `success`,
   * `error`, …), `'primary.6'` shade syntax, or any raw CSS/hex color. Applies to
   * the color-bearing variants (`filled`, `light`, `subtle`, `outline`, `gradient`)
   * and to the text of `ghost`/`link`. Defaults to `primary`. `secondary` stays
   * neutral by design. With no `variant`, a `color` makes the button `filled`.
   */
  color?: ColorProp;
  /** Button size: a size token, or a number (the control height in px). */
  size?: SizeValue;
  /** Whether the button is disabled */
  disabled?: boolean;
  /** Whether button is in loading state (shows loader, sets `aria-busy`) */
  loading?: boolean;
  /** Text to show when loading (if not provided, shows empty text but maintains original width) */
  loadingTitle?: string;
  /**
   * Whether button should fill the full width of its parent container. Buttons
   * size to their content by default; `fullWidth`, an explicit `w`, `flex`, or a flex
   * value in `style` makes them fill instead.
   */
  fullWidth?: boolean;
  /**
   * Flex factor of the button inside a flex row or column, such as `flex={1}`
   * for buttons that share a row equally. Sizes the button's outer wrapper, so
   * the visible button fills the space it gets.
   */
  flex?: number;
  /** Explicit text color override (else derived automatically from variant & color) */
  textColor?: ColorProp;
  /**
   * Icon to show in the center (for icon-only buttons). Icon-only buttons need an
   * accessible name: pass `accessibilityLabel`, or a `tooltip` (used as the name).
   */
  icon?: React.ReactNode;
  /** Content (usually an icon) before the label. */
  startSection?: React.ReactNode;
  /** Content (usually an icon) after the label. */
  endSection?: React.ReactNode;
  /**
   * Tooltip shown on hover/focus — wraps the button in a `Tooltip`.
   * Pass a string for the common case, or a config object to tune the tooltip:
   * `tooltip={{ label: 'Long explanation…', maw: 320, withArrow: true }}`.
   * For an icon-only button without `accessibilityLabel`, the tooltip text is
   * also the button's accessible name.
   */
  tooltip?: TooltipPropValue;
  /**
   * Length of the press / pulse / hover transitions in ms. `0` applies each
   * state instantly (no scale animation). Always 0 under reduced motion.
   * @default 110
   */
  transitionDuration?: number;
  /**
   * Accessible name. Defaults to the button's text; icon-only buttons fall back
   * to the tooltip text.
   */
  accessibilityLabel?: string;
  /** Accessibility hint for screen readers (native) */
  accessibilityHint?: string;
  /** Override props applied to the inner label `<Text>` (style, weight, ff, size, color). */
  labelProps?: Omit<TextProps, 'children'>;
}
