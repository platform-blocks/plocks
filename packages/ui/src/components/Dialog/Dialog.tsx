import React, { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import type { Ref } from 'react';
import { PanResponder, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { ModalWindow, WindowDialog } from '../../core/overlay/ModalWindow';
import { declineTouch, modalCardTouchProps } from '../../core/overlay/modalTouch';
import type { GestureResponderEvent, LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent, PanResponderGestureState, ViewStyle } from 'react-native';
import Animated, {
  Easing,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaInsetsContext } from 'react-native-safe-area-context';

import { Text } from '../Text/Text';
import { Button } from '../Button/Button';
import { Icon } from '../Icon';
import { factory, withStatics } from '../../core/factory';
import { useTheme } from '../../core/theme/ThemeProvider';
import { useThemedStyles } from '../../core/hooks/useThemedStyles';
import { useLatestCallback } from '../../core/hooks/useLatestCallback';
import { resolveSurface } from '../../core/theme/surfaces';
import { resolveScrim, resolveShadow } from '../../core/theme/tokens';
import { useViewport } from '../../core/responsive';
import { isAndroid, isNative, isWeb, webStyle } from '../../core/platform';
import { useTransitionDuration } from '../../core/motion/useTransitionDuration';
import { LayerScope, sanitizeId, useLayer } from '../../core/overlay/useLayer';
import { handleModalRequestClose } from '../../core/overlay/layerStack';
import { OverlayHost } from '../../core/overlay/OverlayHost';
import { a11yProps } from '../../core/accessibility/a11yProps';
import { useA11yId } from '../../core/accessibility/useA11yId';
import { useMergedRef } from '../../core/utils/mergeRefs';
import { useStyleProps } from '../../core/utils/spacing';
import { useAdjustable } from '../../core/accessibility/useAdjustable';
import { useControllableState } from '../../hooks/useControllableState/useControllableState';
import { useKeyboardHeight } from '../../hooks/useKeyboardHeight/useKeyboardHeight';
import { CloseGuardContext, closeReasonFromLayer, useCloseGuardController } from './closeGuard';
import type { DialogCloseReason } from './closeGuard';
import { useDialogStackConfig } from './DialogContext';
import { DialogFooter, useDialogStackDepth, useFooterSlot, useIsBelowBreakpoint } from './shared';
import { pickSnapTarget, resolveSnapHeights, sortSnapIndices } from './snapPoints';
import type { DialogFactoryPayload, DialogFocusable, DialogProps } from './types';

/** Baseline the built-in Dialog timings are authored against. */
const DIALOG_BASE_DURATION = 300;
/** Safety margin so the dialog never touches the viewport edges. */
const HORIZONTAL_MARGIN = 32;
const ZERO_INSETS = { top: 0, bottom: 0, left: 0, right: 0 };
/** Per dialog stacked above: how far a covered dialog shrinks and lifts. */
const STACK_SCALE_STEP = 0.05;
const STACK_OFFSET_STEP = 14;
const SHEET_SPRING = { damping: 25, stiffness: 280, mass: 0.7, overshootClamping: true } as const;

/** RN-web gesture events carry the DOM event's methods on `nativeEvent`. */
interface DomLikeEvent {
  preventDefault?: () => void;
  stopPropagation?: () => void;
}

function DialogBase(props: DialogProps, ref: Ref<View>) {
  const {
    opened = false,
    variant: variantProp = 'modal',
    title,
    accessibilityLabel,
    children,
    closable = true,
    backdrop = true,
    backdropClosable = true,
    shouldClose = false,
    onClose,
    w,
    h,
    radius,
    style,
    showHeader = true,
    bottomSheetSwipeZone = 'container',
    transitionDuration,
    titleProps,
    closeButtonLabel = 'Close dialog',
    autoFocus = false,
    trapFocus = true,
    footer: footerProp,
    stickyHeader = true,
    stickyFooter = true,
    scrollable = false,
    onBeforeClose,
    shouldCloseGuarded = false,
    onCloseDenied,
    fullScreenBelow,
    snapPoints,
    activeSnapPoint,
    defaultActiveSnapPoint,
    onActiveSnapPointChange,
    withHandle,
    handlePosition = 'inside',
    handleLabel = 'Resize sheet',
    withStackTransform,
    testID,
    ...spacingProps
  } = props;

  // Below `fullScreenBelow` every variant presents as the fullscreen one.
  const variant = useIsBelowBreakpoint(fullScreenBelow) ? 'fullscreen' : variantProp;
  const isSheet = variant === 'bottomsheet';

  const slot = useFooterSlot(children);
  const footerContent = footerProp ?? slot.footer;
  const hasFooter = footerContent !== null && footerContent !== undefined && footerContent !== false;
  // Android resizes the modal window for the keyboard itself.
  const keyboardHeight = useKeyboardHeight({ enabled: opened && hasFooter && !isAndroid });

  const theme = useTheme();
  const insets = useContext(SafeAreaInsetsContext) ?? ZERO_INSETS;
  const { width: screenWidth, height: screenHeight } = useViewport();
  const spacingStyles = useStyleProps(spacingProps);
  const titleId = useA11yId(undefined, 'dialog-title');

  const defaultModalMaxWidth = Math.min(w || 500, Math.max(200, screenWidth - HORIZONTAL_MARGIN));
  const modalEffectiveWidth = variant !== 'modal'
    ? undefined
    : Math.min(defaultModalMaxWidth, screenWidth - HORIZONTAL_MARGIN);
  // Edge to edge on phones; only caps (and centers) once the viewport is wider.
  const bottomSheetMaxWidth = Math.min(w ? w : (isNative ? 720 : 600), screenWidth);
  const resolvedRadius = radius ?? (variant === 'bottomsheet' ? 20 : 16);
  const sheetAvailableHeight = Math.max(120, (h ?? Math.max(200, screenHeight - insets.top - 24)) - keyboardHeight);
  const resolvedMaxHeight = variant === 'bottomsheet'
    ? (keyboardHeight > 0 ? sheetAvailableHeight : (h ?? Math.max(200, screenHeight - insets.top - 24)))
    : (variant === 'fullscreen' ? '100%' : (h || '90%'));

  // --- snap points (bottom sheet) ------------------------------------------------------
  const needsContentHeight = isSheet && !!snapPoints && snapPoints.includes('content');
  const [contentHeight, setContentHeight] = useState<number | undefined>(undefined);
  const snapHeights = useMemo(
    () => (isSheet ? resolveSnapHeights(snapPoints, sheetAvailableHeight, contentHeight) : []),
    [isSheet, snapPoints, sheetAvailableHeight, contentHeight]
  );
  const hasSnaps = snapHeights.length > 0;
  const [activeSnapValue, setActiveSnapValue] = useControllableState<number>({
    value: activeSnapPoint,
    defaultValue: defaultActiveSnapPoint,
    finalValue: 0,
    onChange: onActiveSnapPointChange,
  });
  const activeSnap = hasSnaps ? Math.min(snapHeights.length - 1, Math.max(0, Math.round(activeSnapValue))) : 0;
  // The sheet is as tall as its tallest snap point and rests shifted down by
  // `restOffset` at the lower ones.
  const sheetHeight = hasSnaps ? Math.max(...snapHeights) : undefined;
  const restOffset = hasSnaps ? (sheetHeight as number) - snapHeights[activeSnap] : 0;
  const maxRestOffset = hasSnaps ? (sheetHeight as number) - Math.min(...snapHeights) : 0;
  const atTopSnap = restOffset === 0;
  const snapOrder = useMemo(() => sortSnapIndices(snapHeights), [snapHeights]);

  // Enter/exit transition length. `0` (and reduced motion) show and dismiss the
  // dialog instantly; other explicit values scale the built-in timings, which
  // are authored against a 300ms baseline.
  const motionDuration = useTransitionDuration(transitionDuration, DIALOG_BASE_DURATION);
  const instantMotion = motionDuration === 0;
  const ms = useCallback(
    (base: number) => Math.round(base * (motionDuration / DIALOG_BASE_DURATION)),
    [motionDuration]
  );

  const closingRef = useRef(false);
  const invokeOnClose = useLatestCallback(() => {
    closingRef.current = false;
    onClose?.();
  });
  const guard = useCloseGuardController(onBeforeClose);

  // --- stacking --------------------------------------------------------------------------
  const stackConfig = useDialogStackConfig();
  const stacked = (withStackTransform ?? stackConfig.withStackTransform) && variant !== 'fullscreen';
  const maxStackDepth = Math.max(1, stackConfig.maxStackDepth);
  // Derived from the title id rather than a useId of its own.
  const layerId = `plocks-layer-${sanitizeId(titleId)}`;
  // Before useLayer, so this id is known as a dialog when the stack announces it.
  const stackDepth = useDialogStackDepth(layerId, opened);
  const stackAnim = useSharedValue(0);

  // --- layer: Escape / Android back / focus trap + restore ---------------------------
  const containerRef = useRef<View>(null);
  const contentRef = useRef<View>(null);
  const mergedContainerRef = useMergedRef<View>(ref, containerRef);
  const initialFocusRef = typeof autoFocus === 'object' && autoFocus !== null
    ? autoFocus
    : autoFocus === true ? contentRef : undefined;

  const backdropOpacity = useSharedValue(0);
  const slideAnim = useSharedValue(variant === 'bottomsheet' ? screenHeight : 0);
  const scaleAnim = useSharedValue(variant === 'modal' ? 0.8 : 1);
  const maxRestOffsetAnim = useSharedValue(maxRestOffset);

  // Read by the gesture and animation callbacks, which outlive a render.
  const sheetRef = useRef({ hasSnaps, snapHeights, sheetHeight: sheetHeight ?? 0, restOffset, maxRestOffset, atTopSnap, activeSnap, closable });
  sheetRef.current = { hasSnaps, snapHeights, sheetHeight: sheetHeight ?? 0, restOffset, maxRestOffset, atTopSnap, activeSnap, closable };

  /** The exit transition, then `onClose`. Guards have already had their say. */
  const performClose = useLatestCallback(() => {
    if (closingRef.current) return;
    closingRef.current = true;

    if (instantMotion) {
      // No exit transition — land on the closed state and report it immediately.
      backdropOpacity.value = 0;
      if (variant === 'modal') scaleAnim.value = 0.85;
      if (variant === 'bottomsheet') slideAnim.value = screenHeight;
      invokeOnClose();
      return;
    }

    backdropOpacity.value = withTiming(0, { duration: ms(250), easing: Easing.in(Easing.quad) });

    if (variant === 'modal') {
      scaleAnim.value = withTiming(0.85, { duration: ms(220), easing: Easing.in(Easing.back(0.7)) }, (finished) => {
        'worklet';
        if (finished) runOnJS(invokeOnClose)();
      });
    } else if (variant === 'bottomsheet') {
      slideAnim.value = withTiming(screenHeight, { duration: ms(220), easing: Easing.in(Easing.cubic) }, (finished) => {
        'worklet';
        if (finished) runOnJS(invokeOnClose)();
      });
    } else {
      setTimeout(invokeOnClose, ms(250));
    }
  });

  /** A user-initiated close: runs the close guards first. */
  const requestClose = useLatestCallback((reason: DialogCloseReason) => {
    if (!closable || closingRef.current) return;
    guard.run(reason, performClose);
  });

  const notifyCloseDenied = useLatestCallback(onCloseDenied);
  /** A programmatic close (`shouldClose`): unguarded unless asked otherwise. */
  const handleClose = useLatestCallback(() => {
    if (!closable || closingRef.current) return;
    if (shouldCloseGuarded) guard.run('programmatic', performClose, notifyCloseDenied);
    else performClose();
  });

  const handleOutside = isSheet && handlePosition === 'outside';
  const wrapperRef = useRef<View>(null);

  useLayer({
    id: layerId,
    active: opened,
    modal: true,
    onDismiss: (reason) => requestClose(closeReasonFromLayer(reason)),
    closeOnEscape: closable,
    containerRef: handleOutside ? wrapperRef : containerRef,
    trapFocus,
    // Focus always moves in; `autoFocus` only picks where.
    initialFocus: autoFocus === false ? 'container' : 'first-tabbable',
    initialFocusRef: initialFocusRef as React.RefObject<unknown> | undefined,
    restoreFocus: true,
  });

  // Native has no DOM focus: once the enter transition settles, focus the given
  // field (raising its keyboard). Web focus is handled by the layer above.
  useEffect(() => {
    if (!opened || isWeb || typeof autoFocus !== 'object' || autoFocus === null) return undefined;
    const target = autoFocus;
    const timer = setTimeout(() => {
      (target.current as DialogFocusable | null)?.focus?.();
    }, motionDuration);
    return () => clearTimeout(timer);
  }, [opened, autoFocus, motionDuration]);

  // --- swipe-to-dismiss (bottom sheet) -------------------------------------------------
  // With snap points the sheet drags between them even when it cannot be dismissed.
  const swipeEnabled = variant === 'bottomsheet' && (closable || hasSnaps) && bottomSheetSwipeZone !== 'none';
  const showHandle = isSheet && (withHandle ?? swipeEnabled);
  const handleInside = showHandle && !handleOutside;
  // Where the sheet's scroll area sits, and how tall the sheet is, so a drag only
  // takes over once the content is scrolled to the top, and the scrim fades in step.
  const scrollYRef = useRef(0);
  /** Native: the current touch began in the scrolling body, not on the handle or title. */
  const touchInBodyRef = useRef(false);
  const sheetHeightRef = useRef(0);
  const handleScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    scrollYRef.current = event.nativeEvent.contentOffset.y;
  }, []);
  const handleSheetLayout = useCallback((event: LayoutChangeEvent) => {
    sheetHeightRef.current = event.nativeEvent.layout.height;
  }, []);

  // `'content'` snap point: the sheet's natural height is its chrome plus the
  // scroll content, since the sheet itself is pinned to its tallest snap point.
  const measuredRef = useRef({ handle: 0, header: 0, footer: 0, scroll: 0 });
  const bottomInset = insets.bottom;
  const updateContentHeight = useCallback(() => {
    const m = measuredRef.current;
    if (m.scroll <= 0) return;
    const next = Math.round(m.handle + m.header + m.footer + m.scroll + bottomInset);
    setContentHeight((previous) => (previous !== undefined && Math.abs(previous - next) < 1 ? previous : next));
  }, [bottomInset]);
  const measurePart = useCallback((part: 'handle' | 'header' | 'footer') => (event: LayoutChangeEvent) => {
    measuredRef.current[part] = event.nativeEvent.layout.height;
    updateContentHeight();
  }, [updateContentHeight]);
  const measureHandle = useMemo(() => measurePart('handle'), [measurePart]);
  const measureHeader = useMemo(() => measurePart('header'), [measurePart]);
  const measureFooter = useMemo(() => measurePart('footer'), [measurePart]);
  const handleContentSizeChange = useCallback((_: number, height: number) => {
    measuredRef.current.scroll = height;
    updateContentHeight();
  }, [updateContentHeight]);

  /** Moves the sheet to `offset` (px below its tallest position) and restores the scrim. */
  const animateSheetTo = useCallback((offset: number) => {
    if (instantMotion) {
      slideAnim.value = offset;
      backdropOpacity.value = 1;
      return;
    }
    slideAnim.value = withSpring(offset, SHEET_SPRING);
    backdropOpacity.value = withTiming(1, { duration: ms(200), easing: Easing.out(Easing.quad) });
  }, [instantMotion, slideAnim, backdropOpacity, ms]);

  const resyncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (resyncTimerRef.current) clearTimeout(resyncTimerRef.current);
  }, []);
  const animatedRestRef = useRef(restOffset);

  /** Settles the sheet on snap point `index` and reports it. */
  const settleOnSnap = useLatestCallback((index: number) => {
    const sheet = sheetRef.current;
    if (!sheet.hasSnaps) return;
    const target = sheet.sheetHeight - sheet.snapHeights[index];
    animatedRestRef.current = target;
    animateSheetTo(target);
    if (index === sheet.activeSnap) return;
    setActiveSnapValue(index);
    // A controlled owner may refuse the change: fall back to where it says we are.
    if (resyncTimerRef.current) clearTimeout(resyncTimerRef.current);
    resyncTimerRef.current = setTimeout(() => {
      resyncTimerRef.current = null;
      const current = sheetRef.current.restOffset;
      if (current !== target && !closingRef.current) {
        animatedRestRef.current = current;
        animateSheetTo(current);
      }
    }, 0);
  });

  // The active snap point changed from outside (prop, keyboard, content resize).
  useEffect(() => {
    maxRestOffsetAnim.value = maxRestOffset;
    if (animatedRestRef.current === restOffset) return;
    animatedRestRef.current = restOffset;
    if (!opened || closingRef.current) return;
    animateSheetTo(restOffset);
  }, [restOffset, maxRestOffset, maxRestOffsetAnim, opened, animateSheetTo]);

  // Handle keyboard / screen-reader control: steps through the snap points, shortest first.
  const snapRank = Math.max(0, snapOrder.indexOf(activeSnap));
  const handleInteractive = hasSnaps && snapHeights.length > 1 && bottomSheetSwipeZone !== 'none';
  const { adjustableProps: handleAdjustableProps } = useAdjustable({
    value: snapRank,
    min: 0,
    max: Math.max(0, snapHeights.length - 1),
    step: 1,
    largeStep: 1,
    orientation: 'vertical',
    disabled: !handleInteractive,
    label: handleLabel,
    valueText: (rank) => {
      const height = snapHeights[snapOrder[Math.round(rank)] ?? 0] ?? 0;
      return `${Math.round((height / Math.max(1, sheetAvailableHeight)) * 100)}%`;
    },
    onChange: (rank) => settleOnSnap(snapOrder[Math.round(rank)] ?? 0),
  });

  const panResponder = useMemo(() => {
    // A downward, mostly vertical drag with nothing above to scroll back to.
    const claimsDrag = (gestureState: PanResponderGestureState) => {
      if (!swipeEnabled) return false;
      // A pull on the handle or title moves the sheet wherever the body is scrolled to.
      const nothingToScroll = scrollYRef.current <= 0 || (!isWeb && !touchInBodyRef.current);
      const vertical = Math.abs(gestureState.dy) > Math.abs(gestureState.dx);
      if (!sheetRef.current.hasSnaps) {
        return gestureState.dy > 2 && vertical && (bottomSheetSwipeZone === 'handle' || nothingToScroll);
      }
      // Snap points: any vertical drag moves the sheet, except at the tallest
      // snap point, where the body scrolls and only a pull-down from its top does.
      if (!vertical || Math.abs(gestureState.dy) <= 2) return false;
      if (bottomSheetSwipeZone === 'handle' || !sheetRef.current.atTopSnap) return true;
      return gestureState.dy > 0 && nothingToScroll;
    };
    // Back to where the sheet rests (a refused or abandoned drag).
    const settle = () => {
      const rest = sheetRef.current.restOffset;
      if (instantMotion) {
        slideAnim.value = rest;
        backdropOpacity.value = 1;
        return;
      }
      slideAnim.value = withSpring(rest, SHEET_SPRING);
      backdropOpacity.value = withTiming(1, { duration: ms(200), easing: Easing.out(Easing.quad) });
    };
    // Swiped away: the close guards decide; a refusal springs the sheet back.
    const dismissBySwipe = (velocity: number) => {
      const finish = () => {
        if (closingRef.current) return;
        const dismissDuration = ms(Math.max(120, 220 - Math.max(0, velocity) * 60));
        closingRef.current = true;
        if (instantMotion) {
          slideAnim.value = screenHeight;
          backdropOpacity.value = 0;
          invokeOnClose();
        } else {
          slideAnim.value = withTiming(screenHeight, { duration: dismissDuration, easing: Easing.in(Easing.cubic) }, (finished) => {
            'worklet';
            if (finished) runOnJS(invokeOnClose)();
          });
          backdropOpacity.value = withTiming(0, { duration: dismissDuration, easing: Easing.in(Easing.cubic) });
        }
      };
      const status = guard.run('swipe', finish, settle);
      // Waiting on an async guard (or on an earlier one): rest meanwhile.
      if (status === 'pending' || status === 'ignored') settle();
    };
    let dragStart = 0;

    return PanResponder.create({
      // Never claim a touch start — taps reach children (buttons) and scrolling
      // reaches the content. The drag handle alone may take a press outright.
      onStartShouldSetPanResponderCapture: () => false,
      onStartShouldSetPanResponder: (event) => (swipeEnabled && bottomSheetSwipeZone === 'handle') || declineTouch(event),
      // Claim a downward drag before the scroll area does, but only at its top.
      onMoveShouldSetPanResponderCapture: (_, gestureState) => claimsDrag(gestureState),
      onMoveShouldSetPanResponder: (event, gestureState) => claimsDrag(gestureState) || declineTouch(event),
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (event: GestureResponderEvent) => {
        dragStart = sheetRef.current.restOffset;
        if (!isWeb) return;
        // Drop any text selection the drag started on web.
        const domEvent = event.nativeEvent as unknown as DomLikeEvent;
        domEvent.preventDefault?.();
        domEvent.stopPropagation?.();
        (globalThis as { getSelection?: () => { removeAllRanges?: () => void } | null })
          .getSelection?.()?.removeAllRanges?.();
      },
      onPanResponderMove: (event: GestureResponderEvent, gestureState) => {
        if (!swipeEnabled) return;
        if (isWeb) (event.nativeEvent as unknown as DomLikeEvent).preventDefault?.();
        const sheet = sheetRef.current;
        if (sheet.hasSnaps) {
          let next = Math.max(0, dragStart + gestureState.dy);
          // Nothing below the lowest snap point for a sheet that cannot be dismissed.
          if (!sheet.closable && next > sheet.maxRestOffset) next = sheet.maxRestOffset + (next - sheet.maxRestOffset) * 0.2;
          slideAnim.value = next;
          const past = next - sheet.maxRestOffset;
          backdropOpacity.value = past <= 0 ? 1 : Math.max(0, 1 - past / Math.max(1, sheet.sheetHeight - sheet.maxRestOffset));
          return;
        }
        // Only downward movement dismisses; resist a little for feel.
        const dragDistance = Math.max(0, gestureState.dy);
        const offset = dragDistance * 0.8 + (dragDistance > 100 ? (dragDistance - 100) * 0.2 : 0);
        slideAnim.value = offset;
        backdropOpacity.value = Math.max(0, 1 - offset / (sheetHeightRef.current || screenHeight));
      },
      onPanResponderRelease: (_, gestureState) => {
        if (!swipeEnabled) return;
        const dragDistance = gestureState.dy;
        const velocity = gestureState.vy;
        const sheet = sheetRef.current;
        if (sheet.hasSnaps) {
          const offset = Math.max(0, dragStart + dragDistance);
          const target = pickSnapTarget(sheet.snapHeights, sheet.sheetHeight - offset, velocity, sheet.closable);
          if (target === 'dismiss') dismissBySwipe(velocity);
          else settleOnSnap(target);
          return;
        }
        const shouldDismiss =
          dragDistance > screenHeight * 0.25 ||
          (velocity > 0.6 && dragDistance > 50) ||
          (dragDistance > 80 && velocity > 0.2);

        if (shouldDismiss && dragDistance > 0) {
          dismissBySwipe(velocity);
        } else {
          settle();
        }
      },
      onPanResponderTerminate: () => {
        if (swipeEnabled) settle();
      },
    });
  }, [swipeEnabled, bottomSheetSwipeZone, screenHeight, slideAnim, backdropOpacity, invokeOnClose, instantMotion, ms, guard, settleOnSnap]);

  // --- enter / reset ---------------------------------------------------------------------
  useEffect(() => {
    guard.reset();
    if (opened) {
      closingRef.current = false;
      const rest = sheetRef.current.restOffset;
      animatedRestRef.current = rest;
      if (instantMotion) {
        backdropOpacity.value = 1;
        scaleAnim.value = 1;
        slideAnim.value = rest;
        return;
      }
      backdropOpacity.value = withTiming(1, { duration: ms(300), easing: Easing.out(Easing.quad) });
      if (variant === 'modal') {
        scaleAnim.value = withSpring(1, { damping: 18, stiffness: 250, mass: 0.9 });
      } else if (variant === 'bottomsheet') {
        slideAnim.value = screenHeight;
        slideAnim.value = withTiming(rest, { duration: ms(300), easing: Easing.out(Easing.cubic) });
      }
    } else {
      backdropOpacity.value = 0;
      if (variant === 'modal') scaleAnim.value = 0.8;
      else if (variant === 'bottomsheet') slideAnim.value = screenHeight;
    }
  }, [opened, variant, screenHeight, backdropOpacity, scaleAnim, slideAnim, instantMotion, ms, guard]);

  // Covered by other dialogs: step back, one notch per dialog above.
  useEffect(() => {
    if (!stacked) return;
    if (instantMotion) stackAnim.value = stackDepth;
    else stackAnim.value = withTiming(stackDepth, { duration: ms(220), easing: Easing.out(Easing.quad) });
  }, [stacked, stackDepth, stackAnim, instantMotion, ms]);

  useEffect(() => {
    if (shouldClose) handleClose();
  }, [shouldClose, handleClose]);

  // --- styles ------------------------------------------------------------------------------
  const hasHeader = Boolean(title);
  const styles = useThemedStyles((t) => {
    // Level 3 — takes over the screen. Except when it *is* the screen: a
    // fullscreen dialog floats above nothing, so it takes the page surface.
    const surface = resolveSurface(t, variant === 'fullscreen' ? 0 : 3);
    const table: Record<'backdrop' | 'modalContainer' | 'header' | 'content' | 'scroll' | 'closeButton' | 'dragHandle' | 'dragHandleContainer' | 'footer' | 'footerSticky' | 'sheetWrapper' | 'scrollContent', ViewStyle> = {
      backdrop: {
        position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
        backgroundColor: variant === 'fullscreen' ? 'transparent' : resolveScrim(t),
        justifyContent: variant === 'bottomsheet' ? 'flex-end' : 'center',
        alignItems: variant === 'bottomsheet' ? 'stretch' : 'center',
        // Lift the dialog clear of the on-screen keyboard (only tracked with a footer).
        ...(keyboardHeight > 0 && variant !== 'fullscreen' ? { paddingBottom: keyboardHeight } : null),
      },
      modalContainer: {
        backgroundColor: surface.background,
        borderRadius: variant === 'fullscreen' ? 0 : resolvedRadius,
        ...(variant === 'bottomsheet' ? { borderBottomStartRadius: 0, borderBottomEndRadius: 0 } : null),
        overflow: 'hidden',
        maxWidth: variant === 'fullscreen'
          ? '100%'
          : variant === 'bottomsheet' ? bottomSheetMaxWidth : defaultModalMaxWidth,
        maxHeight: resolvedMaxHeight,
        width: variant === 'fullscreen' ? '100%' : variant === 'modal' ? modalEffectiveWidth || 'auto' : '100%',
        height: variant === 'fullscreen' ? '100%' : sheetHeight,
        ...(variant === 'fullscreen' ? { flex: 1, position: 'absolute' as const } : null),
        minWidth: variant === 'modal' ? Math.min(300, Math.max(200, screenWidth - HORIZONTAL_MARGIN)) : undefined,
        alignSelf: 'center',
        paddingTop: variant === 'fullscreen' ? insets.top : 0,
        // A bottom sheet sits on the screen edge too, so it clears the home indicator.
        paddingBottom: variant === 'modal'
          ? 0
          : variant === 'fullscreen' ? Math.max(insets.bottom, keyboardHeight) : insets.bottom,
        ...(handleOutside ? { flexShrink: 1 } : null),
        ...(variant === 'fullscreen' ? null : resolveShadow(t, surface.shadow === 'none' ? 'xl' : surface.shadow)),
      },
      header: {
        alignItems: 'center',
        backgroundColor: showHeader ? surface.background : 'transparent',
        flexDirection: 'row',
        justifyContent: 'space-between',
        padding: 20,
        paddingBottom: 0,
        // The drag handle above already supplies the top spacing.
        ...(handleInside ? { paddingTop: 4 } : null),
      },
      content: {
        ...(variant === 'fullscreen' ? { flex: 1 } : null),
        alignSelf: 'stretch',
        backgroundColor: surface.background,
        width: '100%',
      },
      closeButton: {
        padding: 8,
      },
      scroll: {
        // Shrink to the sheet's max height and scroll the rest.
        flexShrink: 1,
      },
      dragHandle: {
        alignSelf: 'center',
        backgroundColor: handleOutside ? surface.background : t.text.muted,
        borderRadius: 2,
        height: 4,
        opacity: 0.8,
        width: 40,
      },
      dragHandleContainer: {
        // The handle has no margins; hitSlop gives the larger touch target.
        paddingTop: 12,
        paddingBottom: 4,
        paddingHorizontal: 20,
        alignItems: 'center',
        justifyContent: 'center',
        ...webStyle({ cursor: 'grab', userSelect: 'none', WebkitUserSelect: 'none' }),
      },
      footer: {
        alignItems: 'center',
        backgroundColor: surface.background,
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
        justifyContent: 'flex-end',
        paddingHorizontal: 20,
        paddingVertical: 12,
      },
      footerSticky: {
        borderTopColor: surface.border,
        borderTopWidth: StyleSheet.hairlineWidth,
      },
      // Carries the sheet's transform when the handle floats above the card.
      sheetWrapper: {
        alignSelf: 'center',
        maxHeight: resolvedMaxHeight,
        maxWidth: bottomSheetMaxWidth,
        width: '100%',
      },
      scrollContent: {
        flexGrow: 1,
      },
    };
    return table;
  }, [variant, resolvedRadius, resolvedMaxHeight, bottomSheetMaxWidth, defaultModalMaxWidth,
    modalEffectiveWidth, screenWidth, insets.top, insets.bottom, showHeader, hasHeader, swipeEnabled,
    handleInside, handleOutside, sheetHeight, keyboardHeight]);

  // Body padding, in the same longhands the padding props resolve to. Only the
  // edges the caller leaves alone get the default, so `p={0}` (or a `style`
  // padding, shorthand or not) reaches every edge on every platform instead of
  // losing to a default longhand.
  const bodyPadding = useMemo(
    () => getDefaultBodyPadding(variant, hasHeader || handleInside, StyleSheet.flatten([spacingStyles, style])),
    [variant, hasHeader, handleInside, spacingStyles, style]
  );

  const blurBackdrop = isWeb && variant !== 'fullscreen';
  const backdropAnimatedStyle = useAnimatedStyle(() => {
    const opacity = backdropOpacity.value;
    if (!blurBackdrop) return { opacity };
    return { opacity, backdropFilter: `blur(${interpolate(opacity, [0, 1], [0, 3])}px)` };
  });

  const modalAnimatedStyle = useAnimatedStyle(() => {
    if (variant !== 'modal') return {};
    if (!stacked) return { transform: [{ scale: scaleAnim.value }] };
    const depth = stackAnim.value;
    return {
      // Dialogs deeper than `maxStackDepth` are hidden rather than piled up.
      opacity: Math.max(0, Math.min(1, maxStackDepth - depth)),
      transform: [
        { translateY: -depth * STACK_OFFSET_STEP },
        { scale: scaleAnim.value * Math.max(0.5, 1 - depth * STACK_SCALE_STEP) },
      ],
    };
  });

  const bottomSheetAnimatedStyle = useAnimatedStyle(() => {
    if (variant !== 'bottomsheet') return {};
    // Clamp at 0 so the sheet never lifts to show what's under it.
    if (!stacked) return { transform: [{ translateY: Math.max(0, slideAnim.value) }] };
    const depth = stackAnim.value;
    return {
      opacity: Math.max(0, Math.min(1, maxStackDepth - depth)),
      transform: [
        { translateY: Math.max(0, slideAnim.value) - depth * STACK_OFFSET_STEP },
        { scale: Math.max(0.5, 1 - depth * STACK_SCALE_STEP) },
      ],
    };
  });

  // At a lower snap point the sheet's bottom edge is off screen; the pinned
  // footer rides back up by the same amount so it stays on the visible edge.
  const footerAnimatedStyle = useAnimatedStyle(() => {
    if (!hasSnaps) return {};
    return { transform: [{ translateY: -Math.min(Math.max(0, slideAnim.value), maxRestOffsetAnim.value) }] };
  });

  // The bottom sheet always scrolls; the other variants only once there is a
  // footer to pin (or a header to scroll away) or when asked to, so plain
  // dialogs lay out as before. Moving the body into or out of the scroll view
  // remounts it, so once it is in there it stays for as long as the dialog is
  // open: taking the footer away again keeps the body's state, scroll offset
  // and focus.
  const wantsScroll = isSheet || scrollable || hasFooter || (Boolean(title) && !stickyHeader);
  const [scrollLatched, setScrollLatched] = useState(false);
  if (opened ? (wantsScroll && !scrollLatched) : scrollLatched) setScrollLatched(opened);
  const scrolls = wantsScroll || (opened && scrollLatched);

  if (!opened) return null;

  const panHandlers = swipeEnabled ? panResponder.panHandlers : undefined;
  const animatedStyle = variant === 'modal'
    ? modalAnimatedStyle
    : variant === 'bottomsheet' ? bottomSheetAnimatedStyle : null;

  const dialogA11y = a11yProps({
    role: 'dialog',
    modal: true,
    labelledBy: hasHeader ? titleId : undefined,
    label: hasHeader ? undefined : accessibilityLabel,
  });
  // Web: the dialog element spans the whole window, so floating content opened
  // from inside it (tooltips, popovers, menus), which the OverlayHost renders
  // beside the card, is still inside the modal dialog: not cut off by its
  // aria-modal boundary nor left outside any landmark. Native keeps the card.
  const windowA11y = isWeb ? dialogA11y : null;
  const cardA11y = isWeb ? null : dialogA11y;

  const body = (
    <View ref={contentRef} style={[styles.content, bodyPadding, spacingStyles, style]}>
      {slot.body}
    </View>
  );

  const handle = showHandle ? (
    <View
      style={styles.dragHandleContainer}
      hitSlop={{ top: 8, bottom: 16, left: 0, right: 0 }}
      {...(handleInteractive ? { ...handleAdjustableProps, testID: 'dialog-sheet-handle' } : { 'aria-hidden': true })}
      onLayout={needsContentHeight && handleInside ? measureHandle : undefined}
      {...(bottomSheetSwipeZone === 'handle' ? panHandlers : null)}
    >
      <View style={styles.dragHandle} />
    </View>
  ) : null;

  const header = hasHeader ? (
    <View style={styles.header} onLayout={needsContentHeight && stickyHeader ? measureHeader : undefined}>
      {/* drawn at h3 size, but the level under a page's h1, so heading order holds */}
      <Text variant="h3" as="h2" c="primary" nativeID={titleId} {...titleProps}>
        {title || ''}
      </Text>
      {closable && variant !== 'bottomsheet' && (
        <Button
          variant="ghost"
          onPress={() => requestClose('close-button')}
          style={styles.closeButton}
          accessibilityLabel={closeButtonLabel}
        >
          <Icon name="x" size="md" />
        </Button>
      )}
    </View>
  ) : null;

  const footerNode = hasFooter ? (
    <Animated.View
      testID="dialog-footer"
      style={[styles.footer, stickyFooter ? styles.footerSticky : null, slot.footerStyle, stickyFooter ? footerAnimatedStyle : null] as ViewStyle[]}
      onLayout={needsContentHeight && stickyFooter ? measureFooter : undefined}
    >
      {footerContent}
    </Animated.View>
  ) : null;


  const content = (
    <Animated.View
      ref={mergedContainerRef}
      style={[styles.modalContainer, handleOutside ? null : animatedStyle] as ViewStyle[]}
      testID={testID}
      {...(handleOutside ? null : cardA11y)}
      onLayout={variant === 'bottomsheet' ? handleSheetLayout : undefined}
      {...((bottomSheetSwipeZone === 'container' ? panHandlers : undefined) ?? modalCardTouchProps)}
    >
      {handleInside ? handle : null}

      {stickyHeader ? header : null}

      {scrolls ? (
        <ScrollView
          style={hasSnaps || variant === 'fullscreen' ? [styles.scroll, styles.scrollContent] : styles.scroll}
          contentContainerStyle={variant === 'fullscreen' ? styles.scrollContent : undefined}
          onScroll={handleScroll}
          onTouchStart={() => { touchInBodyRef.current = true; }}
          onTouchEnd={() => { touchInBodyRef.current = false; }}
          onTouchCancel={() => { touchInBodyRef.current = false; }}
          scrollEventThrottle={16}
          bounces={false}
          keyboardShouldPersistTaps="handled"
          // Below the tallest snap point a drag moves the sheet, not the content.
          scrollEnabled={hasSnaps ? atTopSnap : undefined}
          onContentSizeChange={needsContentHeight ? handleContentSizeChange : undefined}
        >
          {stickyHeader ? null : header}
          {body}
          {stickyFooter ? null : footerNode}
        </ScrollView>
      ) : body}

      {stickyFooter ? footerNode : null}
    </Animated.View>
  );

  const sheet = handleOutside ? (
    // The handle sits beside the card, so the wrapper is the dialog element:
    // a sibling of a modal view is hidden from screen readers.
    <Animated.View ref={wrapperRef} style={[styles.sheetWrapper, animatedStyle] as ViewStyle[]} {...cardA11y}>
      {handle}
      {content}
    </Animated.View>
  ) : content;

  const host = (
    <OverlayHost layerId={layerId}>
      <View style={{ flex: 1 }}>
        <LayerScope id={layerId}>
          <Animated.View style={[styles.backdrop, backdropAnimatedStyle]}>
            {backdrop && backdropClosable && (
              <Pressable
                testID="dialog-backdrop"
                style={StyleSheet.absoluteFill}
                onPress={() => requestClose('backdrop-press')}
                // The close button / Escape / back are the accessible ways out;
                // the scrim is a pointer affordance only.
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                aria-hidden
                tabIndex={-1}
              />
            )}
            <CloseGuardContext.Provider value={guard.registry}>{sheet}</CloseGuardContext.Provider>
          </Animated.View>
        </LayerScope>
      </View>
    </OverlayHost>
  );

  return (
    <ModalWindow
      visible
      transparent
      animationType="none"
      statusBarTranslucent={variant === 'fullscreen'}
      // Android back reaches the layer stack (topmost layer only); on web the
      // stack already handled Escape on keydown.
      onRequestClose={handleModalRequestClose}
    >
      {/* Nested floating content (Select, Popover, Menu, Tooltip…) opened from
          inside the dialog renders in this host, above the dialog. */}
      <WindowDialog a11y={windowA11y}>{host}</WindowDialog>
    </ModalWindow>
  );
}

const DEFAULT_BODY_PADDING = 20;

/**
 * The body's default padding: 20 on every edge (8 on top below a header or
 * drag handle, which already supply that spacing), none for fullscreen. Edges
 * the caller's body style covers are left out so the caller's value is the only
 * one on that edge.
 */
export function getDefaultBodyPadding(
  variant: DialogProps['variant'],
  belowHeader: boolean,
  bodyStyle: ViewStyle | undefined
): ViewStyle {
  if (variant === 'fullscreen') {
    // Fullscreen bodies have always been edge to edge.
    return {};
  }
  const has = (...keys: (keyof ViewStyle)[]) => keys.some(key => bodyStyle?.[key] !== undefined);
  const padding: ViewStyle = {};
  if (!has('padding', 'paddingVertical', 'paddingTop')) padding.paddingTop = belowHeader ? 8 : DEFAULT_BODY_PADDING;
  if (!has('padding', 'paddingVertical', 'paddingBottom')) padding.paddingBottom = DEFAULT_BODY_PADDING;
  if (!has('padding', 'paddingHorizontal', 'paddingStart', 'paddingLeft')) padding.paddingStart = DEFAULT_BODY_PADDING;
  if (!has('padding', 'paddingHorizontal', 'paddingEnd', 'paddingRight')) padding.paddingEnd = DEFAULT_BODY_PADDING;
  return padding;
}

/**
 * A modal dialog, bottom sheet or fullscreen sheet. Registers a modal layer
 * (Escape / Android back close only the topmost overlay, focus moves in, Tab is
 * trapped, focus is restored on close) and hosts nested floating content so it
 * stacks above the dialog.
 */
const DialogRoot = factory<DialogFactoryPayload>(DialogBase, { displayName: 'Dialog' });

/**
 * A modal dialog, bottom sheet or fullscreen sheet. `Dialog.Footer` as a direct
 * child pins its content to the bottom edge, like the `footer` prop.
 */
export const Dialog = withStatics(DialogRoot, { Footer: DialogFooter });
