import type { ReactNode } from 'react';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';

import type { SizeValue } from '../../core/theme/types';
import type { BaseProps } from '../../core/types/base';
import type { TextProps } from '../Text';

export interface BreadcrumbItem {
  /** The label text for the breadcrumb */
  label: string;

  /**
   * The href/path for navigation. On web an item with `href` and no `onPress`
   * renders as a real link; with `onPress`, the press handler does the routing.
   */
  href?: string;

  /** Custom icon to display before the label (decorative) */
  icon?: ReactNode;

  /** Press handler for the breadcrumb item */
  onPress?: () => void;

  /** Whether this breadcrumb is disabled */
  disabled?: boolean;
}

/** Options for `BreadcrumbsProps.collapse`. */
export interface BreadcrumbsCollapseOptions {
  /**
   * Trailing links that never move into the overflow menu (the current page
   * counts as one).
   * @default 1
   */
  minVisible?: number;
}

export interface BreadcrumbsProps extends BaseProps<ViewStyle> {
  /** Array of breadcrumb items */
  items: BreadcrumbItem[];

  /** Custom separator between breadcrumbs (string, icon, or any React component). Hidden from assistive technology. */
  separator?: ReactNode;

  /**
   * Maximum number of items to show. On its own it collapses the middle of the
   * trail to `first … last`; with `collapse` it caps how many links stay
   * visible, and the rest go into the overflow menu.
   */
  maxItems?: number;

  /**
   * Collapse links that do not fit on one line into an overflow menu behind a
   * "…" trigger. The earliest links collapse first and the current (last) page
   * always stays visible; `{ minVisible }` keeps that many trailing links out
   * of the menu. The trail needs a bounded width to measure against (it fills
   * its parent).
   * @default false
   */
  collapse?: boolean | BreadcrumbsCollapseOptions;

  /**
   * Accessible name of the "…" overflow trigger shown by `collapse`.
   * @default 'Show hidden breadcrumbs'
   */
  overflowLabel?: string;

  /** Size of the breadcrumbs: a font-size token or a px font size. @default 'md' */
  size?: SizeValue;

  /** Whether to show icons */
  showIcons?: boolean;

  /** Custom text styles */
  textStyle?: StyleProp<TextStyle>;

  /** Custom separator styles */
  separatorStyle?: StyleProp<ViewStyle>;

  /** Accessible name of the navigation landmark. @default 'Breadcrumb' */
  accessibilityLabel?: string;

  /** Override props applied to each item's label `<Text>` (style, fw, ff, size, c). */
  labelProps?: Omit<TextProps, 'children'>;

  /** Override props applied to the separator `<Text>` when it's a string. */
  separatorProps?: Omit<TextProps, 'children'>;
}
