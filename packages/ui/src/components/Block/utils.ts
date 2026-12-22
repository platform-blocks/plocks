import type { DimensionValue, ViewStyle } from 'react-native';

import { resolveRadius, resolveShadow, resolveSpacing } from '../../core/theme/tokens';
import type { PlocksTheme } from '../../core/theme/types';
import type { BlockStyleProps } from './types';

type ThemeLike = Partial<PlocksTheme> | null | undefined;

/** Radius prop → px, resolved against `theme.radii`. */
export function blockRadius(radius: BlockStyleProps['radius'], theme?: ThemeLike): number | undefined {
  if (radius === undefined) return undefined;
  return resolveRadius(theme, radius);
}

/** `shadow` token → the theme's cross-platform shadow style. */
export function blockShadow(shadow: BlockStyleProps['shadow'], theme?: ThemeLike): ViewStyle {
  if (shadow === undefined) return {};
  return resolveShadow(theme, shadow);
}

/** Basis / inset prop → a DimensionValue (`'full'` = 100%). */
export function getDimension(value: number | string | undefined): DimensionValue | undefined {
  if (value === undefined) return undefined;
  if (typeof value === 'number') return value;
  if (value === 'auto') return 'auto';
  if (value === 'full') return '100%';
  return value as DimensionValue;
}

/** Gap prop → px, resolved against `theme.spacing`. */
export function blockGap(gap: BlockStyleProps['gap'], theme?: ThemeLike): number | undefined {
  if (gap === undefined) return undefined;
  if (typeof gap === 'number') return gap;
  const resolved = resolveSpacing(theme, gap);
  return typeof resolved === 'number' ? resolved : undefined;
}

function resolveFlexWrap(wrap: BlockStyleProps['wrap']): ViewStyle['flexWrap'] | undefined {
  if (wrap === undefined) return undefined;
  if (typeof wrap === 'boolean') {
    return wrap ? 'wrap' : 'nowrap';
  }
  return wrap;
}

/**
 * Converts Block layout props to a React Native style. The box props (`w`,
 * `bg`, `opacity`, …) are not handled here: they resolve with the spacing
 * props through `useStyleProps`.
 *
 * `start` / `end` are logical insets (mirrored in right-to-left layouts by
 * React Native and react-native-web); `left` / `right` are physical.
 */
export function getBlockStyles(props: BlockStyleProps, theme?: ThemeLike): ViewStyle {
  const style: ViewStyle = {};
  if (props.radius !== undefined) style.borderRadius = blockRadius(props.radius, theme);
  if (props.borderWidth !== undefined) style.borderWidth = props.borderWidth;
  if (props.borderColor !== undefined) style.borderColor = props.borderColor;
  if (props.borderTopWidth !== undefined) style.borderTopWidth = props.borderTopWidth;
  if (props.borderRightWidth !== undefined) style.borderRightWidth = props.borderRightWidth;
  if (props.borderBottomWidth !== undefined) style.borderBottomWidth = props.borderBottomWidth;
  if (props.borderLeftWidth !== undefined) style.borderLeftWidth = props.borderLeftWidth;
  if (props.borderTopColor !== undefined) style.borderTopColor = props.borderTopColor;
  if (props.borderRightColor !== undefined) style.borderRightColor = props.borderRightColor;
  if (props.borderBottomColor !== undefined) style.borderBottomColor = props.borderBottomColor;
  if (props.borderLeftColor !== undefined) style.borderLeftColor = props.borderLeftColor;
  if (props.borderTopLeftRadius !== undefined) style.borderTopLeftRadius = props.borderTopLeftRadius;
  if (props.borderTopRightRadius !== undefined) style.borderTopRightRadius = props.borderTopRightRadius;
  if (props.borderBottomLeftRadius !== undefined) style.borderBottomLeftRadius = props.borderBottomLeftRadius;
  if (props.borderBottomRightRadius !== undefined) style.borderBottomRightRadius = props.borderBottomRightRadius;
  if (props.borderStyle !== undefined) style.borderStyle = props.borderStyle;
  if (props.overflow !== undefined) style.overflow = props.overflow;
  if (props.aspectRatio !== undefined) style.aspectRatio = props.aspectRatio;

  const { translateX, translateY, rotate, shadow, flex, grow, shrink, basis, direction, align, alignSelf, justify, wrap, gap } = props;
  if (translateX !== undefined || translateY !== undefined || rotate !== undefined) {
    style.transform = [
      ...(translateX === undefined ? [] : [{ translateX }]),
      ...(translateY === undefined ? [] : [{ translateY }]),
      ...(rotate === undefined ? [] : [{ rotate }]),
    ];
  }
  if (shadow !== undefined) Object.assign(style, blockShadow(shadow, theme));
  if (flex !== false) style.display = 'flex';
  if (typeof flex === 'number') style.flex = flex;
  if (grow !== undefined) style.flexGrow = typeof grow === 'boolean' ? Number(grow) : grow;
  if (shrink !== undefined) style.flexShrink = typeof shrink === 'boolean' ? Number(shrink) : shrink;
  if (basis !== undefined) style.flexBasis = getDimension(basis);
  if (direction !== undefined) style.flexDirection = direction;
  if (align !== undefined) style.alignItems = align;
  if (alignSelf !== undefined) style.alignSelf = alignSelf;
  if (justify !== undefined) style.justifyContent = justify;
  if (wrap !== undefined) style.flexWrap = resolveFlexWrap(wrap);
  if (gap !== undefined) style.gap = blockGap(gap, theme);

  const { position, top, right, bottom, left, inset, start, end, zIndex } = props;
  if (position !== undefined) style.position = position;
  if (top !== undefined || inset !== undefined) style.top = getDimension(top ?? inset);
  if (right !== undefined || inset !== undefined) style.right = getDimension(right ?? inset);
  if (bottom !== undefined || inset !== undefined) style.bottom = getDimension(bottom ?? inset);
  if (left !== undefined || inset !== undefined) style.left = getDimension(left ?? inset);
  if (start !== undefined) style.start = getDimension(start);
  if (end !== undefined) style.end = getDimension(end);
  if (zIndex !== undefined) style.zIndex = zIndex;
  if (props.touchAction) {
    (style as ViewStyle & { touchAction: BlockStyleProps['touchAction'] }).touchAction = props.touchAction;
  }
  return style;
}
