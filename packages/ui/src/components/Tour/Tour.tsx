import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Dimensions, Keyboard, Pressable, View } from 'react-native';
import type { LayoutChangeEvent, ViewStyle } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';
import { a11yProps } from '../../core/accessibility/a11yProps';
import { announce } from '../../core/accessibility/announce';
import { getNodeText, useA11yId } from '../../core/accessibility/useA11yId';
import { factory, withStatics } from '../../core/factory';
import { useLatestCallback } from '../../core/hooks/useLatestCallback';
import { useI18n } from '../../core/i18n/I18nContext';
import { useReducedMotion } from '../../core/motion/useReducedMotion';
import { resolveDOMElement } from '../../core/overlay/focus';
import { resolvePlacementForDirection, useIsRTL } from '../../core/overlay/placement';
import { useLayer } from '../../core/overlay/useLayer';
import { ViewportPortal } from '../../core/overlay/ViewportPortal';
import { hasDOM, isWeb, webProps, webStyle } from '../../core/platform';
import type { WebKeyboardEvent } from '../../core/platform';
import { pointerEventsStyles } from '../../core/platform/pointerEvents';
import { useTheme } from '../../core/theme/ThemeProvider';
import { resolveScrim } from '../../core/theme/tokens';
import { getZIndex } from '../../core/theme/zIndices';
import { mergeRefs } from '../../core/utils/mergeRefs';
import { calculateOverlayPositionEnhanced } from '../../core/utils/positioning-enhanced';
import { extractStyleProps, useStyleProps } from '../../core/utils/spacing';
import { Button } from '../Button';
import { IconButton } from '../IconButton';
import { Progress } from '../Progress';
import { Surface } from '../Surface';
import { Text } from '../Text';
import {
  getTourTarget,
  measureNode,
  notifyTourTargets,
  registerTourTarget,
  resolveTargetNode,
  subscribeTourTargets,
} from './registry';
import type { TourCardContext, TourCloseReason, TourController, TourLabels, TourProps, TourRect, TourStep, TourTargetProps } from './types';
import { useTour } from './useTour';

const FILL: ViewStyle = { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 };
/**
 * After anything that may have moved the target, an open tour re-reads its
 * position every frame until it has stayed put for this many frames.
 */
const SETTLE_FRAMES = 20;
/** Extra frames granted to a reveal scroll, which starts a little after it is asked for. */
const REVEAL_GRACE_FRAMES = 30;
const EDGE = 8;
const NO_INSETS = { top: 0, right: 0, bottom: 0, left: 0 };

const sameRect = (a: TourRect | null, b: TourRect | null) =>
  a === b || (!!a && !!b && Math.abs(a.x - b.x) < 0.5 && Math.abs(a.y - b.y) < 0.5 && Math.abs(a.width - b.width) < 0.5 && Math.abs(a.height - b.height) < 0.5);

type Frame = { raf: number } | { timeout: ReturnType<typeof setTimeout> };
const requestFrame = (callback: () => void): Frame =>
  (typeof requestAnimationFrame === 'function' ? { raf: requestAnimationFrame(callback) } : { timeout: setTimeout(callback, 16) });
const cancelFrame = (frame: Frame) => {
  if ('raf' in frame) cancelAnimationFrame(frame.raf);
  else clearTimeout(frame.timeout);
};

/** Id of the `<Tour>` whose children are being rendered; its targets belong to it. */
const TourScopeContext = createContext<string | null>(null);

/**
 * Marks the element a tour step highlights. Wraps its children in a View whose
 * window position is what the step's cut-out and card are placed against.
 *
 * Which tour may use it: the one named by `tour`; else the `<Tour>` it is
 * rendered inside; else any tour (a shared target). A tour prefers its own
 * target over a shared one with the same id and never sees another tour's.
 */
export const TourTarget = factory<{ props: TourTargetProps; ref: View }>((all, ref) => {
  const { styleProps, otherProps: { id, tour, children, scrollRef, disabled = false, style, testID } } = extractStyleProps(all);
  const spacing = useStyleProps(styleProps);
  const nodeRef = useRef<View>(null);
  const merged = useMemo(() => mergeRefs(nodeRef, ref), [ref]);
  const enclosing = useContext(TourScopeContext);
  const scope = tour === undefined ? enclosing : typeof tour === 'string' ? tour : tour?.id ?? null;
  useEffect(() => (disabled ? undefined : registerTourTarget(id, { ref: nodeRef, scrollRef }, scope)), [id, scrollRef, disabled, scope]);
  return <View ref={merged} testID={testID} collapsable={false} onLayout={notifyTourTargets} style={[spacing, style]}>{children}</View>;
}, { displayName: 'Tour.Target' });

interface Scrollable {
  scrollTo?: (options: { y: number; animated: boolean }) => void;
  scrollToOffset?: (options: { offset: number; animated: boolean }) => void;
  getInnerViewRef?: () => unknown;
}
interface LayoutMeasurable {
  measureLayout: (relativeTo: never, onSuccess: (x: number, y: number, width: number, height: number) => void, onFail?: () => void) => void;
}

/** Best effort: bring a target that is off screen into view. */
function revealTarget(step: TourStep, tourId: string, node: unknown, viewportHeight: number, animated: boolean) {
  if (isWeb) {
    resolveDOMElement(node)?.scrollIntoView?.({ block: 'center', inline: 'nearest', behavior: animated ? 'smooth' : 'auto' });
    return;
  }
  const scrollRef = step.scrollRef ?? (typeof step.target === 'string' ? getTourTarget(step.target, tourId)?.scrollRef : undefined);
  const scroller = scrollRef?.current as Scrollable | null | undefined;
  const measurable = node as Partial<LayoutMeasurable> | null;
  if (!scroller || typeof measurable?.measureLayout !== 'function') return;
  try {
    const relativeTo = scroller.getInnerViewRef?.() ?? scroller;
    measurable.measureLayout(relativeTo as never, (_x, y, _width, height) => {
      const offset = Math.max(0, y - Math.max(0, (viewportHeight - height) / 3));
      if (scroller.scrollTo) scroller.scrollTo({ y: offset, animated });
      else scroller.scrollToOffset?.({ offset, animated });
    }, () => {});
  } catch {
    // The target isn't inside this scroll container.
  }
}

interface TargetState { stepId: string; rect: TourRect | null; missing: boolean }
type OverlayProps = Omit<TourProps, 'controller' | 'withinPortal' | 'zIndex' | 'closeOnEscape' | 'steps' | 'step' | 'defaultStep' | 'opened' | 'defaultOpened' | 'onOpenChange' | 'onStepChange' | 'onFinish' | 'onSkip' | 'onClose' | 'id' | 'children'> & { controller: TourController; step: TourStep; closeOnEscape: boolean };

function Scrim({ hole, holeKey, radius, color, duration, far }: { hole: TourRect | null; holeKey: string | null; radius: number; color: string; duration: number; far: number }) {
  const x = useSharedValue(hole?.x ?? 0);
  const y = useSharedValue(hole?.y ?? 0);
  const width = useSharedValue(hole?.width ?? 0);
  const height = useSharedValue(hole?.height ?? 0);
  /** The step whose cut-out is on screen. */
  const shown = useRef<string | null>(null);
  const travelEnd = useRef(0);
  useEffect(() => {
    if (!hole) {
      shown.current = null;
      return;
    }
    const from = shown.current;
    shown.current = holeKey;
    // The cut-out travels from one step's target to the next one's; the first
    // of a run appears in place. Within a step it follows its target with no
    // animation at all, which would only make it trail behind a scroll.
    if (from !== null && from !== holeKey) travelEnd.current = Date.now() + duration;
    const remaining = from !== null && duration > 0 ? travelEnd.current - Date.now() : 0;
    const move = (value: number) => (remaining > 0 ? withTiming(value, { duration: remaining }) : value);
    x.value = move(hole.x);
    y.value = move(hole.y);
    width.value = move(hole.width);
    height.value = move(hole.height);
  }, [hole, holeKey, duration, x, y, width, height]);
  const frame = useAnimatedStyle(() => ({ left: x.value, top: y.value, width: width.value, height: height.value }));
  if (!hole) return <View testID="tour-scrim" style={[FILL, { backgroundColor: color }, pointerEventsStyles.none]} />;
  const side: ViewStyle = { position: 'absolute', backgroundColor: color };
  // A quarter-circle bite out of each corner: a ring whose inner edge is the
  // cut-out's corner arc, clipped to the corner square.
  const corner = (vertical: 'top' | 'bottom', horizontal: 'left' | 'right') => (
    <View style={{ position: 'absolute', [vertical]: 0, [horizontal]: 0, width: radius, height: radius, overflow: 'hidden' }}>
      <View style={{ position: 'absolute', [vertical]: -radius, [horizontal]: -radius, width: radius * 4, height: radius * 4, borderRadius: radius * 2, borderWidth: radius, borderColor: color }} />
    </View>
  );
  return (
    <View testID="tour-scrim" style={[FILL, { overflow: 'hidden' }, pointerEventsStyles.none]}>
      <Animated.View testID="tour-spotlight" style={[{ position: 'absolute' }, frame]}>
        <View style={[side, { bottom: '100%', left: -far, right: -far, height: far }]} />
        <View style={[side, { top: '100%', left: -far, right: -far, height: far }]} />
        <View style={[side, { right: '100%', top: 0, bottom: 0, width: far }]} />
        <View style={[side, { left: '100%', top: 0, bottom: 0, width: far }]} />
        {radius > 0 && <>{corner('top', 'left')}{corner('top', 'right')}{corner('bottom', 'left')}{corner('bottom', 'right')}</>}
      </Animated.View>
    </View>
  );
}

/** Invisible press catchers: everything outside the cut-out, and the cut-out itself unless the step lets presses through. */
function PressBlockers({ hole, viewport, blockHole, onPress }: { hole: TourRect | null; viewport: { width: number; height: number }; blockHole: boolean; onPress: () => void }) {
  const blocker = (key: string, style: ViewStyle, press?: () => void) => (
    <Pressable key={key} testID={`tour-blocker-${key}`} accessible={false} focusable={false} importantForAccessibility="no" aria-hidden onPress={press} {...webProps({ tabIndex: -1 })} style={[{ position: 'absolute' }, webStyle({ cursor: 'default' }), style]} />
  );
  if (!hole) return blocker('all', FILL, onPress);
  const bottom = hole.y + hole.height;
  return (
    <>
      {blocker('top', { top: 0, left: 0, right: 0, height: Math.max(0, hole.y) }, onPress)}
      {blocker('bottom', { top: bottom, left: 0, right: 0, height: Math.max(0, viewport.height - bottom) }, onPress)}
      {blocker('left', { top: hole.y, left: 0, width: Math.max(0, hole.x), height: hole.height }, onPress)}
      {blocker('right', { top: hole.y, left: hole.x + hole.width, right: 0, height: hole.height }, onPress)}
      {blockHole && blocker('target', { top: hole.y, left: hole.x, width: hole.width, height: hole.height })}
    </>
  );
}

function TourOverlay(props: OverlayProps) {
  const {
    controller, step, renderCard, labels: labelOverrides, withProgress = false, withCounter = true, withSkip = true, withCloseButton = true,
    scrimOpacity, scrimColor, closeOnScrimPress = false, closeOnEscape, withKeyboardNavigation = true,
    spotlightPadding = 6, spotlightRadius = 8, offset = 12, cardWidth = 320, targetTimeout = 600, onTargetMissing,
    transitionDuration = 250, testID,
  } = props;
  const { id: tourId, index, total, isFirst, isLast, next, back, goTo, finish, skip, close } = controller;
  const theme = useTheme();
  const { t } = useI18n();
  const reduced = useReducedMotion();
  const isRTL = useIsRTL();
  const insets = useContext(SafeAreaInsetsContext) ?? NO_INSETS;
  const titleId = useA11yId(undefined, 'plocks-tour-title');
  const rootRef = useRef<View>(null);
  const cardRef = useRef<View>(null);
  const primaryRef = useRef<View>(null);
  const [viewport, setViewport] = useState(() => {
    const size = Dimensions.get('window');
    return { width: size.width, height: size.height };
  });
  const viewportRef = useRef(viewport);
  viewportRef.current = viewport;
  const [cardSize, setCardSize] = useState<{ width: number; height: number } | null>(null);
  const [measured, setMeasured] = useState<TargetState | null>(null);
  const reportMissing = useLatestCallback(onTargetMissing);
  const stepRef = useRef({ step, index, reduced });
  stepRef.current = { step, index, reduced };

  useLayer({
    active: true,
    modal: true,
    trapFocus: true,
    containerRef: cardRef,
    initialFocusRef: renderCard ? undefined : primaryRef,
    closeOnEscape,
    closeOnBack: closeOnEscape,
    onDismiss: (reason) => close(reason === 'back-button' ? 'back-button' : reason === 'outside-press' ? 'backdrop-press' : 'escape-key'),
  });
  /** Asks the tracking effect below to re-read the target. */
  const trackRef = useRef<() => void>(noop);

  const stepId = step.id;
  const hasTarget = step.target != null;
  // Follows the target without a timer: every signal that it may have moved
  // (its own layout, a scroll, a resize, the keyboard, `remeasure()`) asks for
  // one measurement on the next frame, and measuring carries on frame by frame
  // only until the target has stopped moving.
  useEffect(() => {
    if (!hasTarget) return;
    let cancelled = false;
    let found = false;
    let revealed = false;
    let expired = false;
    let reported = false;
    let frame: Frame | null = null;
    let issued = 0;
    let applied = 0;
    let last: TourRect | null = null;
    let quiet = 0;
    let observed: Element | null = null;
    const resizeObserver = hasDOM && typeof ResizeObserver === 'function' ? new ResizeObserver(() => track()) : null;
    const giveUp = () => {
      if (!reported) {
        reported = true;
        reportMissing(stepRef.current.step, stepRef.current.index);
      }
      setMeasured((current) => (current?.stepId === stepId && current.missing ? current : { stepId, rect: null, missing: true }));
    };
    const schedule = () => {
      if (cancelled || frame) return;
      frame = requestFrame(() => {
        frame = null;
        measure();
      });
    };
    const track = () => {
      quiet = Math.min(quiet, 0);
      // Nothing is on screen to keep in step with yet: look right away.
      if (found) schedule();
      else measure();
    };
    const measure = () => {
      const current = stepRef.current.step;
      const node = resolveTargetNode(current.target, tourId);
      if (!node) {
        if (expired) giveUp();
        return;
      }
      if (resizeObserver) {
        const element = resolveDOMElement(node);
        if (element !== observed) {
          if (observed) resizeObserver.unobserve(observed);
          if (element) resizeObserver.observe(element);
          observed = element;
        }
      }
      const ticket = ++issued;
      // Native layers don't always start at the window origin (an inline tour
      // fills its parent), so the target is read relative to the layer.
      void Promise.all([measureNode(node), isWeb ? null : measureNode(rootRef.current)]).then(([rect, origin]) => {
        if (cancelled || ticket < applied) return;
        applied = ticket;
        if (!rect) {
          if (expired) giveUp();
          return;
        }
        found = true;
        reported = false;
        const local = origin ? { ...rect, x: rect.x - origin.x, y: rect.y - origin.y } : rect;
        if (!revealed && current.scrollIntoView !== false) {
          revealed = true;
          const view = viewportRef.current;
          const visible = local.x >= 0 && local.y >= 0 && local.x + local.width <= view.width && local.y + local.height <= view.height;
          if (!visible) {
            revealTarget(current, tourId, node, view.height, !stepRef.current.reduced);
            quiet = -REVEAL_GRACE_FRAMES;
          }
        }
        quiet = sameRect(last, local) ? quiet + 1 : Math.min(quiet, 0);
        last = local;
        setMeasured((state) => (state?.stepId === stepId && !state.missing && sameRect(state.rect, local) ? state : { stepId, rect: local, missing: false }));
        // Native reports no scrolling, so while presses reach the target (and
        // can scroll what is under it) the target is followed for as long as
        // the step is up; otherwise only until it comes to rest.
        if (quiet < SETTLE_FRAMES || (!isWeb && current.allowTargetInteraction)) schedule();
      });
    };
    trackRef.current = track;
    measure();
    const deadline = setTimeout(() => {
      expired = true;
      // A measurement that never calls back counts as missing too.
      if (found) measure();
      else giveUp();
    }, targetTimeout);
    const unsubscribe = subscribeTourTargets(track);
    const cleanups: Array<() => void> = [];
    if (hasDOM) {
      const listening = { capture: true, passive: true };
      window.addEventListener('resize', track);
      window.addEventListener('scroll', track, listening);
      cleanups.push(() => {
        window.removeEventListener('resize', track);
        window.removeEventListener('scroll', track, listening);
      });
      resizeObserver?.observe(document.documentElement);
      if (typeof MutationObserver === 'function') {
        // Content arriving or being restyled can move the target (or bring a
        // selector target into existence) without resizing anything observed.
        const mutations = new MutationObserver((records) => {
          const own = resolveDOMElement(rootRef.current);
          if (records.some((record) => !own?.contains(record.target))) track();
        });
        mutations.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'style', 'hidden'] });
        cleanups.push(() => mutations.disconnect());
      }
    } else if (!isWeb) {
      const subscriptions = [
        Dimensions.addEventListener('change', track),
        Keyboard.addListener('keyboardDidShow', track),
        Keyboard.addListener('keyboardDidHide', track),
      ];
      cleanups.push(() => subscriptions.forEach((subscription) => subscription?.remove?.()));
    }
    return () => {
      cancelled = true;
      trackRef.current = noop;
      if (frame) cancelFrame(frame);
      clearTimeout(deadline);
      unsubscribe();
      resizeObserver?.disconnect();
      cleanups.forEach((cleanup) => cleanup());
    };
  }, [stepId, hasTarget, targetTimeout, reportMissing, tourId]);

  const state = hasTarget ? (measured?.stepId === stepId ? measured : null) : null;
  const resolved = !hasTarget || !!state;
  const targetMissing = !!state?.missing;
  const rect = state?.rect ?? null;
  const padding = step.spotlightPadding ?? spotlightPadding;
  const hole = useMemo(
    () => (rect ? { x: rect.x - padding, y: rect.y - padding, width: rect.width + padding * 2, height: rect.height + padding * 2 } : null),
    [rect, padding]
  );
  const radius = hole ? Math.max(0, Math.min(step.spotlightRadius ?? spotlightRadius, hole.width / 2, hole.height / 2)) : 0;
  // While the next step's target is still being measured the previous cut-out
  // stays up, so the scrim doesn't flash shut and the cut-out can travel.
  const lastCutout = useRef<{ hole: TourRect; radius: number; stepId: string } | null>(null);
  if (hole) lastCutout.current = { hole, radius, stepId };
  else if (resolved) lastCutout.current = null;
  const cutout = lastCutout.current;

  const labels: TourLabels = useMemo(() => ({
    back: t('plocks.back'),
    next: t('plocks.next'),
    finish: t('plocks.finish'),
    skip: t('plocks.skip'),
    close: t('plocks.close'),
    counter: (current: number, count: number) => t('plocks.step_of', { current, total: count }),
    ...labelOverrides,
  }), [labelOverrides, t]);
  const counter = labels.counter(index + 1, total);

  const titleText = getNodeText(step.title);
  useEffect(() => {
    announce(titleText ? `${titleText}, ${counter}` : counter);
  }, [stepId, titleText, counter]);

  const context: TourCardContext = {
    step, index, total, isFirst, isLast, next, back, goTo, finish, skip, close,
    title: step.title,
    content: null,
    labels,
    titleId,
    targetMissing,
  };
  context.content = typeof step.content === 'function' ? step.content(context) : step.content;

  const width = Math.max(0, Math.min(cardWidth, viewport.width - insets.left - insets.right - EDGE * 2));
  let position: { left: number; top: number } | null = null;
  if (hole && cardSize) {
    const area = { width: viewport.width - insets.left - insets.right, height: viewport.height - insets.top - insets.bottom, padding: EDGE };
    const result = calculateOverlayPositionEnhanced(
      { x: hole.x - insets.left, y: hole.y - insets.top, width: hole.width, height: hole.height },
      { width, height: cardSize.height },
      { placement: resolvePlacementForDirection(step.placement ?? 'bottom', isRTL), offset, viewport: area, flip: true, shift: true, boundary: EDGE, strategy: 'fixed' }
    );
    const clamp = (value: number, max: number) => Math.max(EDGE, Math.min(value, Math.max(EDGE, max)));
    position = {
      left: insets.left + clamp(result.x, area.width - width - EDGE),
      top: insets.top + clamp(result.y, area.height - cardSize.height - EDGE),
    };
  }
  const visible = resolved && (!hole || !!position);

  const onKeyDown = (event: WebKeyboardEvent) => {
    if (!withKeyboardNavigation || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    const element = event.target as { tagName?: string; isContentEditable?: boolean } | undefined;
    if (element?.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(element?.tagName ?? '')) return;
    const forward = (event.key === 'ArrowRight') !== isRTL;
    event.preventDefault();
    if (forward) {
      if (!isLast) next();
    } else back();
  };

  const onRootLayout = (event: LayoutChangeEvent) => {
    const { width: w, height: h } = event.nativeEvent.layout;
    if (w > 0 && h > 0 && (w !== viewport.width || h !== viewport.height)) setViewport({ width: w, height: h });
    trackRef.current();
  };
  const onCardLayout = (event: LayoutChangeEvent) => {
    const { width: w, height: h } = event.nativeEvent.layout;
    if (!cardSize || Math.abs(cardSize.width - w) > 0.5 || Math.abs(cardSize.height - h) > 0.5) setCardSize({ width: w, height: h });
  };

  const color = scrimColor ?? resolveScrim(theme, scrimOpacity);
  const closeFromScrim = () => close('backdrop-press');
  const closeFromButton = () => close('close-button');
  return (
    <View ref={rootRef} testID={testID} collapsable={false} onLayout={onRootLayout} style={[FILL, pointerEventsStyles.boxNone]}>
      <View style={[FILL, scrimColor != null && scrimOpacity != null ? { opacity: scrimOpacity } : null, pointerEventsStyles.none]}>
        <Scrim hole={cutout?.hole ?? null} holeKey={cutout?.stepId ?? null} radius={cutout?.radius ?? 0} color={color} duration={reduced ? 0 : transitionDuration} far={Math.max(viewport.width, viewport.height, 1) * 2} />
      </View>
      <PressBlockers hole={hole} viewport={viewport} blockHole={!step.allowTargetInteraction} onPress={closeOnScrimPress ? closeFromScrim : noop} />
      <View
        style={[
          FILL,
          pointerEventsStyles.boxNone,
          hole ? null : { alignItems: 'center', justifyContent: 'center', paddingTop: insets.top, paddingBottom: insets.bottom, paddingLeft: insets.left, paddingRight: insets.right },
        ]}
      >
        <View
          ref={cardRef}
          testID="tour-card"
          onLayout={onCardLayout}
          {...a11yProps({ role: 'dialog', modal: true, labelledBy: step.title != null ? titleId : undefined, label: step.title != null ? undefined : counter })}
          {...webProps({ onKeyDown, tabIndex: -1 })}
          style={[{ width, opacity: visible ? 1 : 0 }, hole ? { position: 'absolute', left: position?.left ?? 0, top: position?.top ?? 0 } : null]}
        >
          {renderCard ? renderCard(context) : (
            <Surface raised radius="md" shadow="lg" withBorder style={{ padding: 16, gap: 12 }}>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
                <View style={{ flex: 1 }}>
                  {step.title != null && <Text id={titleId} role="heading" aria-level={2} fw="600" size="md">{step.title}</Text>}
                </View>
                {withCloseButton && <IconButton icon="close" variant="ghost" size="xs" accessibilityLabel={labels.close} onPress={closeFromButton} testID="tour-close" />}
              </View>
              {typeof context.content === 'string' || typeof context.content === 'number'
                ? <Text size="sm" c={theme.text.secondary}>{context.content}</Text>
                : context.content}
              {withProgress && <Progress value={((index + 1) / Math.max(1, total)) * 100} size="xs" />}
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                {withCounter && <Text size="xs" c={theme.text.secondary}>{counter}</Text>}
                <View style={{ flex: 1 }} />
                {withSkip && !isLast && <Button size="xs" variant="ghost" onPress={skip}>{labels.skip}</Button>}
                {!isFirst && <Button size="xs" variant="default" onPress={back}>{labels.back}</Button>}
                <Button ref={primaryRef} size="xs" variant="filled" onPress={next}>{isLast ? labels.finish : labels.next}</Button>
              </View>
            </Surface>
          )}
        </View>
      </View>
    </View>
  );
}

const noop = () => {};

function TourRoot(props: TourProps) {
  const { controller: external, id, children, steps, opened, defaultOpened, onOpenChange, step, defaultStep, onStepChange, onFinish, onSkip, onClose, withinPortal = true, zIndex, closeOnEscape = true, ...rest } = props;
  // Hooks can't be conditional, so an idle internal controller exists even when one is passed in.
  const internal = useTour({
    id,
    steps: external ? EMPTY_STEPS : steps ?? EMPTY_STEPS,
    opened: external ? false : opened,
    defaultOpened,
    onOpenChange: external ? undefined : onOpenChange,
    step: external ? undefined : step,
    defaultStep,
    onStepChange: external ? undefined : onStepChange,
    onFinish: external ? undefined : onFinish,
    onSkip: external ? undefined : onSkip,
    onClose: external ? undefined : onClose,
  });
  const controller = external ?? internal;
  const theme = useTheme();
  const overlay = controller.opened && controller.step ? (
    <ViewportPortal withinPortal={withinPortal} zIndex={zIndex ?? getZIndex(theme, 'modal')}>
      <TourOverlay {...rest} controller={controller} step={controller.step} closeOnEscape={closeOnEscape} />
    </ViewportPortal>
  ) : null;
  if (children == null) return overlay;
  return (
    <TourScopeContext.Provider value={controller.id}>
      {children}
      {overlay}
    </TourScopeContext.Provider>
  );
}
TourRoot.displayName = 'Tour';

const EMPTY_STEPS: TourStep[] = [];

/**
 * Guided product walkthrough: dims the screen, cuts a spotlight around each
 * step's `Tour.Target` and shows a card next to it. Place one near the app root.
 *
 * Targets are matched to steps by id. A `Tour.Target` rendered inside
 * `<Tour>…</Tour>`, or given a `tour` prop, belongs to that tour alone; any
 * other target is shared. A tour uses its own target when it has one under the
 * id and a shared one otherwise, so two tours can reuse the same ids.
 *
 * `Tour.remeasure()` asks every open tour to re-read its target's position on
 * the next frame (see `TourController.remeasure`).
 */
export const Tour = withStatics(TourRoot, { Target: TourTarget, remeasure: notifyTourTargets });
