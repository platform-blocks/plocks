import React, { useCallback, useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import type { Ref } from 'react';
import { I18nManager, PanResponder, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import type { LayoutChangeEvent, NativeScrollEvent, NativeSyntheticEvent, PanResponderGestureState, ViewStyle } from 'react-native';
import Animated, {
  Easing,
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
import { resolveRadius, resolveScrim, resolveShadow } from '../../core/theme/tokens';
import { getZIndex } from '../../core/theme/zIndices';
import { useViewport } from '../../core/responsive';
import { isNative, isWeb } from '../../core/platform';
import { pointerEventsStyles } from '../../core/platform/pointerEvents';
import { useDirection } from '../../core/providers/DirectionProvider';
import { useTransitionDuration } from '../../core/motion/useTransitionDuration';
import { LayerScope, useLayer } from '../../core/overlay/useLayer';
import { handleModalRequestClose } from '../../core/overlay/layerStack';
import { ModalWindow, WindowDialog } from '../../core/overlay/ModalWindow';
import { declineTouch, modalCardTouchProps } from '../../core/overlay/modalTouch';
import { OverlayHost, getTopOverlayHost, isOverlayHostOpen, subscribeOverlayHosts } from '../../core/overlay/OverlayHost';
import type { OverlayApiValue } from '../../core/providers/OverlayProvider';
import { ViewportPortal } from '../../core/overlay/ViewportPortal';
import { a11yProps } from '../../core/accessibility/a11yProps';
import { useA11yId } from '../../core/accessibility/useA11yId';
import { useMergedRef } from '../../core/utils/mergeRefs';
import { useStyleProps } from '../../core/utils/spacing';
import { getDefaultBodyPadding } from '../Dialog/Dialog';
import { CloseGuardContext, closeReasonFromLayer, useCloseGuardController } from '../Dialog/closeGuard';
import type { DialogCloseReason } from '../Dialog/closeGuard';
import { DialogFooter, useFooterSlot, useIsBelowBreakpoint } from '../Dialog/shared';
import type { DrawerFactoryPayload, DrawerPosition, DrawerProps, DrawerSize } from './types';

const DRAWER_BASE_DURATION = 250;
const ZERO_INSETS = { top: 0, bottom: 0, left: 0, right: 0 };
const SIZE_TOKENS: Record<string, number> = { xs: 280, sm: 340, md: 400, lg: 520, xl: 680 };
const FILL: ViewStyle = { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 };

type Side = 'left' | 'right' | 'top' | 'bottom';

/** `start` / `end` as a physical edge for the reading direction. */
export function resolveDrawerSide(position: DrawerPosition, isRTL: boolean): Side {
  if (position === 'start') return isRTL ? 'right' : 'left';
  if (position === 'end') return isRTL ? 'left' : 'right';
  return position;
}

/** `size` as a style dimension; `undefined` for `'auto'` (fit the content). */
export function resolveDrawerSize(size: DrawerSize): number | `${number}%` | undefined {
  if (size === 'auto') return undefined;
  if (typeof size === 'number') return size;
  if (size in SIZE_TOKENS) return SIZE_TOKENS[size];
  if (size.endsWith('%')) return size as `${number}%`;
  const px = parseFloat(size);
  return Number.isFinite(px) ? px : SIZE_TOKENS.md;
}

interface DrawerSurfaceProps extends DrawerProps {
  /** Rendered in an RN modal window (true) or in the app's overlay layer (false). */
  inWindow: boolean;
  /** False while a kept-mounted drawer is closed and its exit has finished. */
  visible: boolean;
  onExited: () => void;
  panelRef: Ref<View>;
}

function DrawerSurface(props: DrawerSurfaceProps) {
  const {
    opened = false,
    onClose,
    position = 'right',
    size = 'md',
    title,
    accessibilityLabel,
    titleProps,
    children,
    withCloseButton = true,
    closeButtonLabel = 'Close drawer',
    withOverlay = true,
    closeOnBackdropPress = true,
    closeOnEscape = true,
    trapFocus,
    returnFocus = true,
    withSwipe = isNative,
    footer: footerProp,
    radius = 0,
    fullScreenBelow,
    onBeforeClose,
    transitionDuration,
    style,
    testID,
    inWindow,
    visible,
    onExited,
    panelRef,
    // Consumed by the host component.
    keepMounted: _keepMounted,
    zIndex: _zIndex,
    ...spacingProps
  } = props;

  const theme = useTheme();
  const insets = useContext(SafeAreaInsetsContext) ?? ZERO_INSETS;
  const viewport = useViewport();
  const { isRTL } = useDirection();
  const spacingStyles = useStyleProps(spacingProps);
  const titleId = useA11yId(undefined, 'drawer-title');
  const fullScreen = useIsBelowBreakpoint(fullScreenBelow);

  const side = resolveDrawerSide(position, isRTL);
  const horizontal = side === 'left' || side === 'right';
  /** +1 when leaving means moving right / down, -1 for left / up. */
  const sign = side === 'right' || side === 'bottom' ? 1 : -1;

  const duration = useTransitionDuration(transitionDuration, DRAWER_BASE_DURATION);
  const instant = duration === 0;

  const slot = useFooterSlot(children);
  const footerContent = footerProp ?? slot.footer;
  const hasFooter = footerContent !== null && footerContent !== undefined && footerContent !== false;
  const hasTitle = Boolean(title);
  const hasHeader = hasTitle || withCloseButton;

  // --- motion --------------------------------------------------------------------------
  /** 0 = off screen, 1 = open. */
  const progress = useSharedValue(0);
  /** px the panel is being dragged toward its edge. */
  const drag = useSharedValue(0);
  /** The panel's measured reach along its axis; the viewport until it has laid out. */
  const extent = useSharedValue(horizontal ? viewport.width : viewport.height);
  const extentRef = useRef(horizontal ? viewport.width : viewport.height);

  const guard = useCloseGuardController(onBeforeClose);
  const openedRef = useRef(opened);
  openedRef.current = opened;
  const handleExited = useLatestCallback(() => {
    if (!openedRef.current) onExited();
  });

  useEffect(() => {
    guard.reset();
    if (opened) {
      drag.value = 0;
      progress.value = instant ? 1 : withTiming(1, { duration, easing: Easing.out(Easing.cubic) });
      return;
    }
    if (instant) {
      progress.value = 0;
      handleExited();
      return;
    }
    progress.value = withTiming(0, { duration, easing: Easing.in(Easing.cubic) }, (finished) => {
      'worklet';
      if (finished) runOnJS(handleExited)();
    });
  }, [opened, instant, duration, progress, drag, guard, handleExited]);

  /** A user-initiated close: the guards decide, then the owner is asked to close. */
  const requestClose = useLatestCallback((reason: DialogCloseReason) => {
    if (!openedRef.current) return 'ignored' as const;
    return guard.run(reason, () => onClose?.());
  });

  // --- layer: Escape / Android back / focus --------------------------------------------
  const containerRef = useRef<View>(null);
  const mergedPanelRef = useMergedRef<View>(panelRef, containerRef);
  const { id: layerId } = useLayer({
    active: opened,
    modal: withOverlay,
    onDismiss: (reason) => {
      requestClose(closeReasonFromLayer(reason));
    },
    closeOnEscape,
    containerRef,
    trapFocus: trapFocus ?? withOverlay,
    // A non-modal panel does not pull focus away from the page, unless it
    // was asked to keep focus inside.
    autoFocus: withOverlay || trapFocus === true,
    initialFocus: 'container',
    restoreFocus: returnFocus,
  });

  // --- swipe toward the edge to dismiss ------------------------------------------------
  const scrollRef = useRef({ y: 0, atEnd: true });
  const handleScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    scrollRef.current = {
      y: contentOffset.y,
      atEnd: contentOffset.y + layoutMeasurement.height >= contentSize.height - 1,
    };
  }, []);

  const panResponder = useMemo(() => {
    const toward = (g: PanResponderGestureState) => sign * (horizontal ? g.dx : g.dy);
    const across = (g: PanResponderGestureState) => Math.abs(horizontal ? g.dy : g.dx);
    const claims = (g: PanResponderGestureState) => {
      if (!withSwipe || !openedRef.current) return false;
      const distance = toward(g);
      if (distance <= 4 || distance <= across(g)) return false;
      // Top / bottom drawers share their axis with the body's scroll: only
      // take over once the content has nothing left to scroll that way.
      if (horizontal) return true;
      return side === 'bottom' ? scrollRef.current.y <= 0 : scrollRef.current.atEnd;
    };
    const rest = () => {
      drag.value = instant ? 0 : withSpring(0, { damping: 25, stiffness: 280, mass: 0.7, overshootClamping: true });
    };
    return PanResponder.create({
      // Never claim a touch start, but keep RN Modal from claiming it either.
      onStartShouldSetPanResponder: declineTouch,
      onMoveShouldSetPanResponder: (event, g) => claims(g) || declineTouch(event),
      onMoveShouldSetPanResponderCapture: (_, g) => claims(g),
      onPanResponderTerminationRequest: () => false,
      onPanResponderMove: (_, g) => {
        drag.value = Math.max(0, toward(g));
      },
      onPanResponderRelease: (_, g) => {
        const distance = toward(g);
        const velocity = sign * (horizontal ? g.vx : g.vy);
        const dismiss = distance > extentRef.current * 0.33 || (velocity > 0.5 && distance > 24);
        if (dismiss) requestClose('swipe');
        // Allowed: the exit transition takes over from here. Refused or
        // pending: the panel springs back to rest.
        rest();
      },
      onPanResponderTerminate: rest,
    });
  }, [withSwipe, horizontal, side, sign, drag, instant, requestClose]);

  const handlePanelLayout = useCallback((event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    const next = horizontal ? width : height;
    if (next <= 0) return;
    extentRef.current = next;
    extent.value = next;
  }, [horizontal, extent]);

  // --- styles ----------------------------------------------------------------------------
  const resolvedSize = fullScreen ? undefined : resolveDrawerSize(size);
  const resolvedRadius = fullScreen ? 0 : resolveRadius(theme, radius);
  // React Native mirrors `left` / `right` styles in RTL; undo that so a
  // physical edge stays physical (transforms are never mirrored).
  const mirrored = isNative && I18nManager.isRTL && I18nManager.doLeftAndRightSwapInRTL;
  const styleSide: Side = horizontal && mirrored ? (side === 'left' ? 'right' : 'left') : side;

  const styles = useThemedStyles((t) => {
    const surface = resolveSurface(t, 3);
    const edge: ViewStyle = fullScreen
      ? { top: 0, right: 0, bottom: 0, left: 0 }
      : horizontal
        ? { top: 0, bottom: 0, [styleSide]: 0, width: resolvedSize, maxWidth: '100%' }
        : { left: 0, right: 0, [styleSide]: 0, height: resolvedSize, maxHeight: '100%' };
    const corners: ViewStyle = resolvedRadius === 0 ? {} : styleSide === 'left'
      ? { borderTopRightRadius: resolvedRadius, borderBottomRightRadius: resolvedRadius }
      : styleSide === 'right'
        ? { borderTopLeftRadius: resolvedRadius, borderBottomLeftRadius: resolvedRadius }
        : styleSide === 'top'
          ? { borderBottomLeftRadius: resolvedRadius, borderBottomRightRadius: resolvedRadius }
          : { borderTopLeftRadius: resolvedRadius, borderTopRightRadius: resolvedRadius };
    const table: Record<'scrim' | 'panel' | 'header' | 'closeButton' | 'scroll' | 'body' | 'footer', ViewStyle> = {
      scrim: {
        ...FILL,
        backgroundColor: resolveScrim(t),
      },
      panel: {
        position: 'absolute',
        ...edge,
        ...corners,
        backgroundColor: surface.background,
        overflow: 'hidden',
        // The panel touches the screen edges it is docked to.
        paddingTop: side === 'bottom' && !fullScreen ? 0 : insets.top,
        paddingBottom: side === 'top' && !fullScreen ? 0 : insets.bottom,
        ...resolveShadow(t, surface.shadow === 'none' ? 'xl' : surface.shadow),
      },
      header: {
        alignItems: 'center',
        flexDirection: 'row',
        gap: 12,
        justifyContent: hasTitle ? 'space-between' : 'flex-end',
        padding: 20,
        paddingBottom: 0,
      },
      closeButton: {
        padding: 8,
      },
      scroll: {
        // Fill a sized panel; shrink (and scroll) inside one that fits its content.
        flexGrow: resolvedSize === undefined && !horizontal && !fullScreen ? 0 : 1,
        flexShrink: 1,
      },
      body: {
        alignSelf: 'stretch',
      },
      footer: {
        alignItems: 'center',
        borderTopColor: surface.border,
        borderTopWidth: StyleSheet.hairlineWidth,
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
        justifyContent: 'flex-end',
        paddingHorizontal: 20,
        paddingVertical: 12,
      },
    };
    return table;
  }, [fullScreen, horizontal, side, styleSide, resolvedSize, resolvedRadius, insets.top, insets.bottom, hasTitle]);

  const bodyPadding = useMemo(
    () => getDefaultBodyPadding('modal', hasHeader, StyleSheet.flatten([spacingStyles, style])),
    [hasHeader, spacingStyles, style]
  );

  const panelAnimatedStyle = useAnimatedStyle(() => {
    const offset = sign * ((1 - progress.value) * extent.value + drag.value);
    return { transform: [horizontal ? { translateX: offset } : { translateY: offset }] };
  });
  const scrimAnimatedStyle = useAnimatedStyle(() => ({
    opacity: progress.value * Math.max(0, 1 - drag.value / Math.max(1, extent.value)),
  }));

  const dialogA11y = a11yProps({
    role: 'dialog',
    modal: withOverlay,
    labelledBy: hasTitle ? titleId : undefined,
    label: hasTitle ? undefined : accessibilityLabel,
  });
  // As in Dialog: in a modal window on web the dialog element is the whole
  // window, so floating content hosted beside the panel is still inside it.
  const windowA11y = inWindow && isWeb ? dialogA11y : null;
  const panelA11y = windowA11y ? null : dialogA11y;

  const panel = (
    <Animated.View
      ref={mergedPanelRef}
      style={[styles.panel, panelAnimatedStyle] as ViewStyle[]}
      testID={testID}
      onLayout={handlePanelLayout}
      {...panelA11y}
      {...(withSwipe ? panResponder.panHandlers : modalCardTouchProps)}
    >
      {hasHeader && (
        <View style={styles.header}>
          {hasTitle && (
            <Text variant="h3" as="h2" c="primary" nativeID={titleId} {...titleProps}>
              {title}
            </Text>
          )}
          {withCloseButton && (
            <Button
              variant="ghost"
              onPress={() => {
                requestClose('close-button');
              }}
              style={styles.closeButton}
              accessibilityLabel={closeButtonLabel}
              testID="drawer-close-btn"
            >
              <Icon name="x" size="md" />
            </Button>
          )}
        </View>
      )}
      <ScrollView
        style={styles.scroll}
        onScroll={handleScroll}
        scrollEventThrottle={16}
        bounces={false}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.body, bodyPadding, spacingStyles, style]}>{slot.body}</View>
      </ScrollView>
      {hasFooter && (
        <View testID="drawer-footer" style={[styles.footer, slot.footerStyle]}>
          {footerContent}
        </View>
      )}
    </Animated.View>
  );

  const layer = (
    <LayerScope id={layerId}>
      {withOverlay && (
        <Animated.View style={[styles.scrim, scrimAnimatedStyle]}>
          {closeOnBackdropPress && (
            <Pressable
              testID="drawer-backdrop"
              style={StyleSheet.absoluteFill}
              onPress={() => {
                requestClose('backdrop-press');
              }}
              // The close button / Escape / back are the accessible ways out.
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              aria-hidden
              tabIndex={-1}
            />
          )}
        </Animated.View>
      )}
      <CloseGuardContext.Provider value={guard.registry}>{panel}</CloseGuardContext.Provider>
    </LayerScope>
  );

  if (inWindow) {
    return (
      <WindowDialog a11y={windowA11y}>
        {/* Popovers, selects and menus opened inside render in this host, above the drawer. */}
        <OverlayHost layerId={layerId}>
          <View style={{ flex: 1 }}>{layer}</View>
        </OverlayHost>
      </WindowDialog>
    );
  }

  return (
    <View
      style={[FILL, pointerEventsStyles.boxNone, visible ? null : HIDDEN]}
      accessibilityElementsHidden={!visible}
      importantForAccessibility={visible ? 'auto' : 'no-hide-descendants'}
    >
      {layer}
    </View>
  );
}

const HIDDEN: ViewStyle = { display: 'none' };

/**
 * Where a drawer that lives in the overlay layer renders for one stay on
 * screen: the overlay host of the topmost modal open at the moment the drawer
 * opens (so it shows above that Dialog, inside its window), or null for the
 * nearest OverlayProvider. Picked once per opening, because moving between
 * hosts remounts the content: a drawer opened before a dialog stays under
 * it. Falls back to null if that modal goes away first.
 */
function useDrawerHost(shown: boolean, enabled: boolean): OverlayApiValue | null {
  const [session, setSession] = useState<{ shown: boolean; host: OverlayApiValue | null }>(
    () => ({ shown, host: shown && enabled ? getTopOverlayHost() : null })
  );
  let host = session.host;
  if (session.shown !== shown) {
    host = shown && enabled ? getTopOverlayHost() : null;
    setSession({ shown, host });
  }
  const hostOpen = useSyncExternalStore(
    subscribeOverlayHosts,
    () => host === null || isOverlayHostOpen(host),
    () => true
  );
  return enabled && hostOpen ? host : null;
}

function DrawerBase(props: DrawerProps, ref: Ref<View>) {
  const { opened = false, withOverlay = true, keepMounted = false, zIndex } = props;
  const theme = useTheme();

  // Stays true through the exit transition, after `opened` has turned false.
  const [present, setPresent] = useState(opened);
  if (opened && !present) setPresent(true);
  const handleExited = useCallback(() => setPresent(false), []);

  const visible = opened || present;
  // A kept-mounted drawer stays where it was first mounted: changing host
  // would remount the content it exists to preserve.
  const host = useDrawerHost(visible, !keepMounted && !withOverlay);
  if (!visible && !keepMounted) return null;

  // A modal drawer lives in a native modal window, like Dialog. A non-modal
  // one must leave the page interactive, and a kept-mounted one must survive
  // being hidden; neither is possible in an RN Modal, so those render in an
  // overlay layer instead: the one of the dialog they are rendered in or (non
  // modal) opened over, else the app's.
  const inWindow = withOverlay && !keepMounted;
  const surface = (
    <DrawerSurface {...props} inWindow={inWindow} visible={visible} onExited={handleExited} panelRef={ref} />
  );

  if (inWindow) {
    return (
      <ModalWindow
        visible
        transparent
        animationType="none"
        statusBarTranslucent
        // Android back reaches the layer stack (topmost layer only).
        onRequestClose={handleModalRequestClose}
      >
        {surface}
      </ModalWindow>
    );
  }

  return <ViewportPortal zIndex={zIndex ?? getZIndex(theme, 'modal')} host={host}>{surface}</ViewportPortal>;
}

const DrawerRoot = factory<DrawerFactoryPayload>(DrawerBase, { displayName: 'Drawer' });

/**
 * A panel that slides in from an edge of the screen. Modal by default — it
 * shares Dialog's layer, scrim, focus handling, Android-back and close-guard
 * behaviour — or, with `withOverlay={false}`, a non-modal side panel that
 * leaves the page interactive. `Drawer.Footer` as a direct child pins its
 * content to the bottom edge, like the `footer` prop.
 */
export const Drawer = withStatics(DrawerRoot, { Footer: DialogFooter });
