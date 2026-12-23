import type { ReactNode, RefObject } from 'react';
import type { StyleProp, View, ViewStyle } from 'react-native';

import type { BaseProps, SpacingValue } from '../../core/types/base';
import type { BreakpointKey } from '../../core/theme/tokens';
import type { TextProps } from '../Text';
import type { DialogCloseGuard } from './closeGuard';
import type { DialogSnapPoint } from './snapPoints';

/** Something that can take focus: a TextInput, an imperative field handle, a host view. */
export interface DialogFocusable {
  focus?: () => void;
}

/**
 * Where focus goes when the dialog opens. Focus always moves into the dialog
 * (it is modal); this picks the element.
 * - `false` (default) — the dialog itself, so screen readers announce it and
 *   Tab enters it without popping an on-screen keyboard.
 * - `true` — the first focusable element inside the dialog body (web).
 * - a ref — that element (e.g. an `Input`'s `inputRef`), on every platform.
 */
export type DialogAutoFocus = boolean | RefObject<DialogFocusable | null>;

export type DialogVariant = 'modal' | 'bottomsheet' | 'fullscreen';

// Public props for the <Dialog /> component
export interface DialogProps extends BaseProps {
  /** Whether the dialog is shown. */
  opened?: boolean;
  /** Presentation style of the dialog. @default 'modal' */
  variant?: DialogVariant;
  /** Title shown in the header; also the dialog's accessible name. */
  title?: string | null;
  /** Accessible name when there is no `title`. */
  accessibilityLabel?: string;
  /** Dialog body content. */
  children: ReactNode;
  /** Allows the user to close the dialog via the close button, Escape and Android back. @default true */
  closable?: boolean;
  /** Whether to render the dimming backdrop behind the dialog. @default true */
  backdrop?: boolean;
  /** Whether tapping the backdrop should close the dialog. @default true */
  backdropClosable?: boolean;
  /** Triggers the close animation when set to true. */
  shouldClose?: boolean;
  /** Called when the dialog requests to close (after the exit transition). */
  onClose?: () => void;
  /** Optional explicit width for the dialog content (modal/bottomsheet). */
  w?: number;
  /** Optional explicit height for the dialog content. */
  h?: number;
  /** Corner radius for the dialog container (bottom sheet rounds top corners only). */
  radius?: number;
  /** Style overrides for the dialog body. */
  style?: StyleProp<ViewStyle>;
  /**
   * Body padding, in every variant. Defaults to 20 (8 on top below a title or
   * the bottom-sheet handle; 0 for `fullscreen`). `p={0}` lets content such as
   * a banner image run edge to edge; `px` / `py` / `pt` / `pb` / `pl` / `pr`
   * set single edges and leave the rest at the default.
   */
  p?: SpacingValue;
  /** Whether to paint the header area with the dialog surface. @default true */
  showHeader?: boolean;
  /** Controls which part of the bottom sheet responds to swipe-to-dismiss gestures */
  bottomSheetSwipeZone?: 'container' | 'handle' | 'none';
  /**
   * Length of the open/close transition in ms; the built-in timings scale
   * against a 300ms baseline. `0` shows and dismisses the dialog instantly.
   * Always 0 under reduced motion.
   * @default 300
   */
  transitionDuration?: number;
  /** Override props applied to the title `<Text>` (style, weight, ff, size, color). */
  titleProps?: Omit<TextProps, 'children'>;
  /** Accessible label of the close button. @default 'Close dialog' */
  closeButtonLabel?: string;
  /**
   * Where focus lands when the dialog opens. See {@link DialogAutoFocus}.
   * @default false
   */
  autoFocus?: DialogAutoFocus;
  /**
   * Keep Tab focus cycling inside the dialog while it is open (web). Focus
   * always returns to the previously focused element when it closes.
   * @default true
   */
  trapFocus?: boolean;
  /**
   * Content pinned to the bottom edge of the dialog, usually its actions. Laid
   * out as a row aligned to the end. A direct child `<Dialog.Footer>` does the
   * same. The footer clears the bottom safe-area inset and the on-screen
   * keyboard, and the body above it scrolls.
   */
  footer?: ReactNode;
  /**
   * Keep the title bar pinned while the body scrolls. `false` lets it scroll
   * away with the content.
   * @default true
   */
  stickyHeader?: boolean;
  /**
   * Keep the footer pinned while the body scrolls. `false` puts it at the end
   * of the scrolling content.
   * @default true
   */
  stickyFooter?: boolean;
  /**
   * Put the body of a modal or fullscreen dialog in the dialog's scroll view
   * from the start. By default those variants only get one once there is a
   * footer to pin (or a non-sticky header), and moving the body into it
   * remounts the body; set this when a footer may appear while the dialog is
   * open, so the body keeps its state, scroll position and focus. A bottom
   * sheet always scrolls. Leave it off around content that scrolls itself
   * (a `FlatList`).
   * @default false
   */
  scrollable?: boolean;
  /**
   * Close guard: called before every user-initiated close (close button,
   * Escape, backdrop press, bottom-sheet swipe, Android back) with what asked.
   * Return or resolve `false` to keep the dialog open. While a returned
   * promise is pending, further close attempts are ignored. Descendants can
   * add their own guards with `useDialogCloseGuard`; all must allow.
   * `shouldClose` (a programmatic close) skips the guard unless
   * `shouldCloseGuarded` is set.
   */
  onBeforeClose?: DialogCloseGuard;
  /** Run a `shouldClose` request through the close guard too. @default false */
  shouldCloseGuarded?: boolean;
  /** Called when a guarded `shouldClose` request was refused, so the owner can reset `shouldClose`. */
  onCloseDenied?: () => void;
  /**
   * Render as the `fullscreen` variant while the viewport is narrower than
   * this theme breakpoint (`'sm'`) or width in px.
   */
  fullScreenBelow?: BreakpointKey | number;
  /**
   * Bottom sheet: the heights the sheet can rest at — fractions (0–1) of the
   * available height, px (numbers above 1, `'320px'`), `'50%'`, or
   * `'content'`. Dragging settles on the nearest one, taking the release
   * velocity into account; dragging well below the lowest one dismisses the
   * sheet (when `closable`, and through the close guard). The body scrolls
   * only at the tallest snap point; below it a vertical drag moves the sheet.
   */
  snapPoints?: ReadonlyArray<DialogSnapPoint>;
  /** Index into `snapPoints` of the snap point the sheet rests at (controlled). */
  activeSnapPoint?: number;
  /** Index into `snapPoints` the sheet opens at (uncontrolled). @default 0 */
  defaultActiveSnapPoint?: number;
  /** Called with the index into `snapPoints` when the sheet settles on another snap point. */
  onActiveSnapPointChange?: (index: number) => void;
  /**
   * Bottom sheet: show the drag handle. Defaults to shown whenever the sheet
   * can be dragged (swipe-to-dismiss or snap points). With snap points the
   * handle is focusable on web — Arrow Up / Down (Home / End) move between
   * snap points — and is exposed to screen readers as an adjustable control.
   */
  withHandle?: boolean;
  /**
   * Where the handle sits: `inside` the sheet's top edge, or `outside`,
   * floating just above it on the scrim.
   * @default 'inside'
   */
  handlePosition?: 'inside' | 'outside';
  /** Accessible name of the drag handle when it switches snap points. @default 'Resize sheet' */
  handleLabel?: string;
  /**
   * When other dialogs are open on top of this one, keep it visible behind
   * them, scaled down and nudged up a step per dialog above (modal and bottom
   * sheet variants). Defaults to the `DialogProvider`'s `withStackTransform`,
   * else `false`.
   */
  withStackTransform?: boolean;
}

export interface DialogFactoryPayload {
  props: DialogProps;
  ref: View;
}

// Internal configuration object stored in context for stacked dialogs
export interface DialogConfig {
  id: string;
  variant: DialogVariant;
  content: ReactNode;
  title?: string;
  accessibilityLabel?: string;
  closable?: boolean;
  onClose?: () => void;
  backdrop?: boolean;
  backdropClosable?: boolean;
  isClosing?: boolean; // Flag used to animate out before removal
  bottomSheetSwipeZone?: 'container' | 'handle' | 'none';
  w?: number;
  h?: number;
  radius?: number;
  style?: StyleProp<ViewStyle>;
  /** Body padding (see `DialogProps.p`); `0` for edge-to-edge content. */
  p?: SpacingValue;
  showHeader?: boolean;
  titleProps?: Omit<TextProps, 'children'>;
  /** Where focus lands when the dialog opens. See {@link DialogAutoFocus}. */
  autoFocus?: DialogAutoFocus;
  /** Trap Tab focus inside the dialog (web, default true). */
  trapFocus?: boolean;
  /** Content pinned to the bottom edge (see `DialogProps.footer`). */
  footer?: ReactNode;
  /** Keep the title bar pinned while the body scrolls (default true). */
  stickyHeader?: boolean;
  /** Keep the footer pinned while the body scrolls (default true). */
  stickyFooter?: boolean;
  /** Put the body in the dialog's scroll view from the start (see `DialogProps.scrollable`). */
  scrollable?: boolean;
  /**
   * Close guard, run before every user-initiated close; return or resolve
   * `false` to keep the dialog open. `closeDialog(id)` skips it unless called
   * with `{ guarded: true }`.
   */
  onBeforeClose?: DialogCloseGuard;
  /** Set while a `closeDialog(id, { guarded: true })` request is running the close guard. */
  closeGuarded?: boolean;
  /** Render fullscreen below this breakpoint name or px width. */
  fullScreenBelow?: BreakpointKey | number;
  /** Bottom-sheet snap points (see `DialogProps.snapPoints`). */
  snapPoints?: ReadonlyArray<DialogSnapPoint>;
  /** Controlled index into `snapPoints`. */
  activeSnapPoint?: number;
  /** Index into `snapPoints` the sheet opens at. */
  defaultActiveSnapPoint?: number;
  /** Called with the index when the sheet settles on another snap point. */
  onActiveSnapPointChange?: (index: number) => void;
  /** Show the bottom-sheet drag handle. */
  withHandle?: boolean;
  /** Handle inside the sheet's top edge or floating above it. */
  handlePosition?: 'inside' | 'outside';
}

/** Options of `closeDialog`. */
export interface DialogCloseOptions {
  /**
   * Run the dialog's close guard (`onBeforeClose`, `useDialogCloseGuard`)
   * first, with reason `'programmatic'`; the dialog stays open when a guard
   * refuses. By default a programmatic close skips the guard.
   * @default false
   */
  guarded?: boolean;
}

// Value shape provided by DialogContext
export interface DialogContextValue {
  dialogs: DialogConfig[];
  openDialog: (config: Omit<DialogConfig, 'id'> & { id?: string }) => string;
  /** Closes a dialog. Skips its close guard unless `{ guarded: true }` is passed. */
  closeDialog: (id: string, options?: DialogCloseOptions) => void;
  removeDialog: (id: string) => void;
  closeAllDialogs: () => void;
}
