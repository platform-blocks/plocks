import type { ReactNode } from 'react';
import type { StyleProp, View, ViewStyle } from 'react-native';

import type { BaseProps, SpacingValue } from '../../core/types/base';
import type { BreakpointKey } from '../../core/theme/tokens';
import type { DialogCloseGuard } from '../Dialog/closeGuard';
import type { TextProps } from '../Text';

/**
 * The edge a drawer slides in from. `start` / `end` follow the reading
 * direction (`start` is the left edge in LTR, the right edge in RTL).
 */
export type DrawerPosition = 'left' | 'right' | 'top' | 'bottom' | 'start' | 'end';

/**
 * How far the drawer reaches from its edge (width for side drawers, height for
 * top / bottom ones): px, a percentage of the viewport (`'40%'`), a size token
 * (`xs` 280, `sm` 340, `md` 400, `lg` 520, `xl` 680) or `'auto'` to fit its content.
 */
export type DrawerSize = number | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'auto' | `${number}%`;

export interface DrawerProps extends BaseProps {
  /** Whether the drawer is shown. The exit transition runs when this turns false. */
  opened?: boolean;
  /**
   * Called when the user asks to close the drawer (close button, Escape,
   * backdrop press, swipe, Android back) and the close guard allows it. Set
   * `opened` to false in response.
   */
  onClose?: () => void;
  /** Edge the drawer slides in from. @default 'right' */
  position?: DrawerPosition;
  /** Width (side drawers) or height (top / bottom) of the panel. @default 'md' */
  size?: DrawerSize;
  /** Title shown in the header; also the drawer's accessible name. */
  title?: string | null;
  /** Accessible name when there is no `title`. */
  accessibilityLabel?: string;
  /** Override props applied to the title `<Text>`. */
  titleProps?: Omit<TextProps, 'children'>;
  /** Drawer body content. A direct child `<Drawer.Footer>` is pinned to the bottom like `footer`. */
  children?: ReactNode;
  /** Show the close button in the header. @default true */
  withCloseButton?: boolean;
  /** Accessible label of the close button. @default 'Close drawer' */
  closeButtonLabel?: string;
  /**
   * Dim and block the page behind the drawer. `false` makes it a non-modal
   * panel: no scrim, no focus trap, and the page stays interactive. A
   * non-modal drawer opened while a `Dialog` (or modal drawer) is open renders
   * inside that dialog's window, above it; one that was already open stays
   * under a dialog opened later.
   * @default true
   */
  withOverlay?: boolean;
  /** Close when the scrim is pressed. @default true */
  closeOnBackdropPress?: boolean;
  /** Close on Escape (web) and Android hardware back. @default true */
  closeOnEscape?: boolean;
  /**
   * Keep Tab focus cycling inside the drawer (web). Setting it on a non-modal
   * drawer (`withOverlay={false}`) also moves focus into the panel when it opens.
   * @default withOverlay
   */
  trapFocus?: boolean;
  /**
   * Return focus to the element that had it when the drawer opened, if focus
   * is inside the drawer when it closes (web). Applies to modal and non-modal
   * drawers alike.
   * @default true
   */
  returnFocus?: boolean;
  /** Swipe the panel toward its edge to dismiss it. @default true on iOS / Android, false on web */
  withSwipe?: boolean;
  /** Content pinned to the bottom edge of the panel, usually its actions; the body above it scrolls. */
  footer?: ReactNode;
  /** Corner radius of the panel's inner corners (px or a radius token). @default 0 */
  radius?: number | 'xs' | 'sm' | 'md' | 'lg' | 'xl';
  /**
   * Keep the drawer's content mounted (hidden) while it is closed, so its
   * state survives. A kept-mounted drawer renders in an overlay layer rather
   * than in a native modal window, and stays in the one it was mounted in:
   * rendered inside a `Dialog` it shows above that dialog, but rendered
   * outside one it sits below any open `Dialog` on iOS / Android (a native
   * modal window always draws over the app's root view).
   * @default false
   */
  keepMounted?: boolean;
  /** Cover the whole viewport while it is narrower than this theme breakpoint (`'sm'`) or px width. */
  fullScreenBelow?: BreakpointKey | number;
  /**
   * Close guard: called before every user-initiated close with what asked.
   * Return or resolve `false` to keep the drawer open; while a returned promise
   * is pending, further close attempts are ignored (a swiped panel springs
   * back). Descendants can add guards with `useDialogCloseGuard`.
   */
  onBeforeClose?: DialogCloseGuard;
  /**
   * Length of the slide transition in ms; `0` shows and hides instantly.
   * Always 0 under reduced motion.
   * @default 250
   */
  transitionDuration?: number;
  /**
   * Body padding. Defaults to 20 (8 on top below the header); `p={0}` lets
   * content run edge to edge, `px` / `py` / `pt` / … set single edges.
   */
  p?: SpacingValue;
  /** Stacking order of a non-modal or kept-mounted drawer. @default theme `modal` layer */
  zIndex?: number;
  /** Style overrides for the drawer body. */
  style?: StyleProp<ViewStyle>;
}

export interface DrawerFactoryPayload {
  props: DrawerProps;
  ref: View;
}
