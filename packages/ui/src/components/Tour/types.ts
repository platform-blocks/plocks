import type React from 'react';
import type { ViewStyle } from 'react-native';
import type { BaseProps } from '../../core/types/base';
import type { PlacementType } from '../../core/utils/positioning-enhanced';

/** A ScrollView / FlatList-like ref the tour can scroll to reveal a target. */
export type TourScrollRef = React.RefObject<unknown>;

/** Rectangle in window coordinates. */
export interface TourRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * What closed a tour. The names match `DialogCloseReason` where they overlap.
 * - `finish` — the last step was completed (its primary button, `next()` on the last step, or `finish()`)
 * - `skip` — the Skip button, or `skip()`
 * - `close-button` — the card's close button
 * - `escape-key` — Escape (web)
 * - `backdrop-press` — a press on the scrim (`closeOnScrimPress`)
 * - `back-button` — Android hardware back
 * - `programmatic` — `close()` without a reason
 */
export type TourCloseReason =
  | 'finish'
  | 'skip'
  | 'close-button'
  | 'escape-key'
  | 'backdrop-press'
  | 'back-button'
  | 'programmatic';

/** What a step's `content` function and lifecycle callbacks receive. */
export interface TourStepContext {
  /** The step being shown. */
  step: TourStep;
  /** Zero-based index of the step. */
  index: number;
  /** Number of steps in the tour. */
  total: number;
  /** Whether this is the first step. */
  isFirst: boolean;
  /** Whether this is the last step. */
  isLast: boolean;
  /** Go to the next step; finishes the tour on the last step. */
  next: () => void;
  /** Go to the previous step. */
  back: () => void;
  /** Jump to a step by index or id. */
  goTo: (step: number | string) => void;
  /** Close the tour as completed. */
  finish: () => void;
  /** Close the tour as skipped. */
  skip: () => void;
  /** Close the tour for another reason; neither `onFinish` nor `onSkip` is called. @default 'programmatic' */
  close: (reason?: TourCloseReason) => void;
}

export interface TourStep {
  /** Unique id of the step. */
  id: string;
  /** Heading of the step card; also labels the dialog. */
  title?: React.ReactNode;
  /** Body of the step card. A function receives the step context. */
  content: React.ReactNode | ((context: TourStepContext) => React.ReactNode);
  /**
   * What to highlight: the `id` of a mounted `Tour.Target`. The tour looks
   * among its own targets first (those inside `<Tour>…</Tour>` or with a
   * matching `tour` prop), then among targets that name no tour; a target that
   * belongs to another tour is never used. On web it may also be a CSS selector
   * or a function returning an element. Without a target the card is centered
   * like a modal.
   */
  target?: string | (() => Element | null);
  /** Side of the target the card prefers; flips and shifts to stay on screen. @default 'bottom' */
  placement?: PlacementType;
  /** Space between the target and the edge of the cut-out, px. */
  spotlightPadding?: number;
  /** Corner radius of the cut-out, px. */
  spotlightRadius?: number;
  /** Let presses inside the cut-out reach the target. @default false */
  allowTargetInteraction?: boolean;
  /** Called when the step becomes the active step. */
  onEnter?: (step: TourStep, index: number) => void;
  /** Called when the step stops being the active step. */
  onLeave?: (step: TourStep, index: number) => void;
  /** Scroll the target into view before highlighting it. @default true */
  scrollIntoView?: boolean;
  /** Scroll container holding the target (native); overrides the `scrollRef` of its `Tour.Target`. */
  scrollRef?: TourScrollRef;
}

export interface UseTourOptions {
  /**
   * Identifies the tour to its targets: `<Tour.Target tour="…">` belongs to
   * the tour with that id. @default a generated id
   */
  id?: string;
  /** Steps of the tour, in order. */
  steps: TourStep[];
  /** Whether the tour starts opened (uncontrolled). @default false */
  defaultOpened?: boolean;
  /** Whether the tour is opened (controlled). */
  opened?: boolean;
  /** Called when the tour opens or closes. */
  onOpenChange?: (opened: boolean) => void;
  /** Index of the active step (controlled). */
  step?: number;
  /** Index of the initial step (uncontrolled). @default 0 */
  defaultStep?: number;
  /** Called when the active step changes. */
  onStepChange?: (index: number, step: TourStep) => void;
  /** Called when the tour is completed from its last step or with `finish()`. */
  onFinish?: () => void;
  /**
   * Called when the user skips the tour (the Skip button or `skip()`); receives
   * the step it was closed on. Escape, the close button and the scrim are not
   * skips: see `onClose`.
   */
  onSkip?: (step: TourStep | undefined, index: number) => void;
  /**
   * Called whenever the tour closes itself, whatever the reason, with the step
   * it was closed on. Runs before `onFinish` / `onSkip`. Not called when a
   * controlled `opened` is set to false from outside.
   */
  onClose?: (reason: TourCloseReason, step: TourStep | undefined, index: number) => void;
}

export interface TourController {
  /** Id of the tour; pass it (or the controller) to `Tour.Target`'s `tour` prop. */
  id: string;
  /** Whether the tour is showing. */
  opened: boolean;
  /** The active step, or `undefined` when there are no steps. */
  step: TourStep | undefined;
  /** Zero-based index of the active step. */
  index: number;
  /** Number of steps. */
  total: number;
  /** All steps of the tour. */
  steps: TourStep[];
  /** Open the tour, at `index` when given, else at the current step. */
  start: (index?: number) => void;
  /** Go to the next step; finishes the tour on the last step. */
  next: () => void;
  /** Go to the previous step. No-op on the first step. */
  back: () => void;
  /** Jump to a step by index or id. Unknown ids and out-of-range indexes are ignored. */
  goTo: (step: number | string) => void;
  /** Close the tour as completed and call `onFinish`. */
  finish: () => void;
  /** Close the tour as skipped and call `onSkip`. */
  skip: () => void;
  /**
   * Close the tour and call `onClose` with `reason`; `'finish'` and `'skip'`
   * also call `onFinish` / `onSkip`. @default 'programmatic'
   */
  close: (reason?: TourCloseReason) => void;
  /**
   * Re-read the active target's position on the next frame. The tour follows
   * layout changes (and, on web, scrolling) by itself; call this from a native
   * scroll container's `onScroll` when the target can scroll while the tour is
   * open, or after moving the target with a transform.
   */
  remeasure: () => void;
  /** Whether the active step is the first. */
  isFirst: boolean;
  /** Whether the active step is the last. */
  isLast: boolean;
}

export interface TourLabels {
  /** @default 'Back' (`plocks.back`) */
  back: string;
  /** @default 'Next' (`plocks.next`) */
  next: string;
  /** @default 'Finish' (`plocks.finish`) */
  finish: string;
  /** @default 'Skip' (`plocks.skip`) */
  skip: string;
  /** Accessible name of the close button. @default 'Close' (`plocks.close`) */
  close: string;
  /** Step counter text. @default (current, total) => `${current} of ${total}` (`plocks.step_of`) */
  counter: (current: number, total: number) => string;
}

/** What `renderCard` receives. */
export interface TourCardContext extends TourStepContext {
  /** The step title. */
  title: React.ReactNode;
  /** The step content, already resolved when it was a function. */
  content: React.ReactNode;
  /** Resolved labels. */
  labels: TourLabels;
  /** Put this id on the element that titles the step so the dialog is labelled by it. */
  titleId: string;
  /** Whether the step's target could not be found and the card is centered instead. */
  targetMissing: boolean;
}

export interface TourProps extends Pick<BaseProps<ViewStyle>, 'testID'> {
  /** Controller from `useTour`. When set, `id` and the state props and callbacks below are ignored: pass them to `useTour`. */
  controller?: TourController;
  /**
   * Identifies the tour to its targets: `<Tour.Target tour="…">` belongs to
   * the tour with that id. @default a generated id
   */
  id?: string;
  /**
   * Content that belongs to this tour. Every `Tour.Target` inside is this
   * tour's own, so its ids cannot collide with another tour's. Optional:
   * targets outside (with no `tour` prop) are shared by all tours.
   */
  children?: React.ReactNode;
  /** Steps of the tour (when no `controller` is passed). */
  steps?: TourStep[];
  /** Whether the tour is opened (controlled). */
  opened?: boolean;
  /** Whether the tour starts opened (uncontrolled). @default false */
  defaultOpened?: boolean;
  /** Called when the tour opens or closes. */
  onOpenChange?: (opened: boolean) => void;
  /** Index of the active step (controlled). */
  step?: number;
  /** Index of the initial step (uncontrolled). @default 0 */
  defaultStep?: number;
  /** Called when the active step changes. */
  onStepChange?: (index: number, step: TourStep) => void;
  /** Called when the tour is completed from its last step. */
  onFinish?: () => void;
  /** Called when the user skips the tour with the Skip button; not for Escape, the close button or the scrim (see `onClose`). */
  onSkip?: (step: TourStep | undefined, index: number) => void;
  /** Called whenever the tour closes itself, with what closed it and the step it was on. Runs before `onFinish` / `onSkip`. */
  onClose?: (reason: TourCloseReason, step: TourStep | undefined, index: number) => void;
  /** Replace the step card. The returned element is placed and focus-trapped like the default card. */
  renderCard?: (context: TourCardContext) => React.ReactNode;
  /** Button and counter text. Defaults are translated through `useI18n` (`plocks.back`, `plocks.next`, `plocks.finish`, `plocks.skip`, `plocks.close`, `plocks.step_of`). */
  labels?: Partial<TourLabels>;
  /** Show a progress bar in the card. @default false */
  withProgress?: boolean;
  /** Show the "2 of 5" step counter. @default true */
  withCounter?: boolean;
  /** Show the Skip button. @default true */
  withSkip?: boolean;
  /** Show the close button. @default true */
  withCloseButton?: boolean;
  /** Opacity of the scrim, 0–1. Defaults to the theme scrim token's own alpha. */
  scrimOpacity?: number;
  /** Scrim color. @default theme.backgrounds.scrim */
  scrimColor?: string;
  /** Close the tour when the scrim is pressed (reason `backdrop-press`). @default false */
  closeOnScrimPress?: boolean;
  /** Close the tour on Escape (web, reason `escape-key`) / hardware back (Android, reason `back-button`). @default true */
  closeOnEscape?: boolean;
  /** Left / Right arrow keys move between steps (web). @default true */
  withKeyboardNavigation?: boolean;
  /** Default space between a target and the edge of the cut-out, px. @default 6 */
  spotlightPadding?: number;
  /** Default corner radius of the cut-out, px. @default 8 */
  spotlightRadius?: number;
  /** Gap between the cut-out and the card, px. @default 12 */
  offset?: number;
  /** Width of the card, px; capped to the viewport. @default 320 */
  cardWidth?: number;
  /** How long to wait for a step's target to mount before centering the card, ms. @default 600 */
  targetTimeout?: number;
  /** Called when a step's target was not found within `targetTimeout`. */
  onTargetMissing?: (step: TourStep, index: number) => void;
  /**
   * Duration of the cut-out's travel from one step's target to the next, ms.
   * 0 under reduced motion. Following a target that moves (scrolling, layout)
   * is never animated. @default 250
   */
  transitionDuration?: number;
  /** Render at the app root through the OverlayProvider. @default true */
  withinPortal?: boolean;
  /** Stacking order. @default theme modal layer */
  zIndex?: number;
}

export interface TourTargetProps extends BaseProps<ViewStyle> {
  /** Id steps refer to in `target`. */
  id: string;
  /**
   * The tour this target belongs to: a controller from `useTour`, or a tour's
   * `id`. Only that tour resolves it. Defaults to the enclosing `<Tour>` when
   * the target is rendered inside one; otherwise the target is shared, and any
   * tour without a target of its own under this id may use it. Pass `null` to
   * share a target that sits inside a `<Tour>`.
   */
  tour?: TourController | string | null;
  /** The element to highlight. */
  children?: React.ReactNode;
  /** Scroll container holding the target, so the tour can scroll it into view on native. */
  scrollRef?: TourScrollRef;
  /** Skip registration, e.g. while the element is hidden. @default false */
  disabled?: boolean;
}
