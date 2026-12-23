import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { DimensionValue, LayoutChangeEvent, ViewStyle } from 'react-native';

import { useAdjustable } from '../../core/accessibility/useAdjustable';
import type { KeyboardEventLike } from '../../core/accessibility/keyboard';
import { readKey } from '../../core/accessibility/keyboard';
import { factory } from '../../core/factory';
import type { DragPoint } from '../../core/gestures/types';
import { useDragGesture } from '../../core/gestures/useDragGesture';
import { useLatestCallback } from '../../core/hooks/useLatestCallback';
import { hasDOM } from '../../core/platform/flags';
import { pointerEventsStyles } from '../../core/platform/pointerEvents';
import { webStyle } from '../../core/platform/webStyle';
import { useDirection } from '../../core/providers/DirectionProvider';
import { useTheme } from '../../core/theme/ThemeProvider';
import { resolveLineColor } from '../../core/theme/resolveColors';
import { resolveRadius } from '../../core/theme/tokens';
import { useMergedRef } from '../../core/utils/mergeRefs';
import { extractStyleProps, useStyleProps } from '../../core/utils/spacing';
import { useControllableState } from '../../hooks/useControllableState';
import type { CompareSliderHandleState, CompareSliderProps } from './types';

const HANDLE_SIZE = 36;
const DEFAULT_LABEL = 'Comparison slider';

const clampPercent = (value: number) => {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, value));
};

/** Pointer positions resolve to two decimals: finer than a pixel on any realistic size. */
const roundPercent = (value: number) => Math.round(value * 100) / 100;

const styles = StyleSheet.create({
  root: { position: 'relative', overflow: 'hidden' },
  fill: { position: 'absolute', top: 0, bottom: 0, start: 0, end: 0 },
  clip: { position: 'absolute', top: 0, start: 0, overflow: 'hidden' },
  clipContent: { position: 'absolute', top: 0, start: 0 },
  divider: { position: 'absolute' },
  handleAnchor: {
    position: 'absolute',
    width: HANDLE_SIZE,
    height: HANDLE_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  handle: {
    width: HANDLE_SIZE,
    height: HANDLE_SIZE,
    borderRadius: HANDLE_SIZE / 2,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  grip: { borderRadius: 1 },
});

/**
 * A before/after reveal: two layers fill the same box and a divider decides how
 * much of the `before` layer covers the `after` layer.
 *
 * The `before` layer is clipped by a wrapper whose size is the percentage while
 * its content keeps the full container size, so nothing reflows or rescales as
 * the divider moves and any content works (images, charts, whole layouts).
 *
 * It is a slider to assistive technology: one focusable handle with
 * `role="slider"`, a percentage value, arrow / PageUp / PageDown / Home / End
 * on the web and increment / decrement actions on native.
 */
export const CompareSlider = factory<{ props: CompareSliderProps; ref: View }>((props, ref) => {
  const {
    before,
    after,
    value: valueProp,
    defaultValue,
    onChange,
    onChangeEnd,
    orientation = 'horizontal',
    handle,
    withHandle = true,
    dividerColor,
    dividerWidth = 2,
    trackOnHover = false,
    disabled = false,
    step = 1,
    largeStep = 10,
    radius,
    accessibilityLabel,
    'aria-label': ariaLabel,
    style,
    testID,
    ...rest
  } = props;

  const theme = useTheme();
  const { isRTL } = useDirection();
  const spacingStyles = useStyleProps(extractStyleProps(rest).styleProps);
  const horizontal = orientation === 'horizontal';

  const [rawValue, setValue] = useControllableState<number>({
    value: valueProp,
    defaultValue,
    finalValue: 50,
    onChange,
  });
  const value = clampPercent(rawValue);

  // The latest position, written synchronously so consecutive pointer samples
  // and the release callback never read a value from a stale render.
  const valueRef = useRef(value);
  valueRef.current = value;

  const emitChangeEnd = useLatestCallback(onChangeEnd);

  const apply = useCallback(
    (next: number) => {
      const clamped = clampPercent(next);
      if (clamped === valueRef.current) return;
      valueRef.current = clamped;
      setValue(clamped);
    },
    [setValue]
  );

  const [size, setSize] = useState({ width: 0, height: 0 });
  const sizeRef = useRef(size);
  sizeRef.current = size;

  /** Position (percent from the leading edge) under a point in container coordinates. */
  const positionToValue = useCallback(
    (x: number, y: number, width: number, height: number) => {
      const length = horizontal ? width : height;
      if (!(length > 0)) return valueRef.current;
      const along = horizontal ? (isRTL ? length - x : x) : y;
      return roundPercent(clampPercent((along / length) * 100));
    },
    [horizontal, isRTL]
  );

  const pointToValue = useCallback(
    (point: DragPoint) =>
      positionToValue(
        point.x,
        point.y,
        point.width > 0 ? point.width : sizeRef.current.width,
        point.height > 0 ? point.height : sizeRef.current.height
      ),
    [positionToValue]
  );

  const drag = useDragGesture({
    enabled: !disabled,
    // The perpendicular direction stays with the page, so a tall comparison
    // does not trap vertical scrolling on touch screens.
    axis: horizontal ? 'x' : 'y',
    cursor: disabled ? 'default' : horizontal ? 'ew-resize' : 'ns-resize',
    // Pressing anywhere jumps the divider there, then the same press keeps dragging.
    onStart: (point) => apply(pointToValue(point)),
    onMove: (point) => apply(pointToValue(point)),
    onEnd: () => emitChangeEnd(valueRef.current),
    onCancel: () => emitChangeEnd(valueRef.current),
  });
  const rootRef = useMergedRef(drag.ref, ref);
  const dragOnLayout = drag.onLayout;

  const handleLayout = useCallback(
    (event: LayoutChangeEvent) => {
      const { width, height } = event.nativeEvent.layout;
      setSize((current) => (current.width === width && current.height === height ? current : { width, height }));
      dragOnLayout(event);
    },
    [dragOnLayout]
  );

  // Web: follow the pointer without a press. A DOM listener, since
  // react-native-web forwards no move event that fires without a button held.
  const dragRef = drag.ref;
  const isDragging = drag.isDragging;
  const draggingRef = useRef(isDragging);
  draggingRef.current = isDragging;
  useEffect(() => {
    if (!hasDOM || !trackOnHover || disabled) return undefined;
    const node = dragRef.current as unknown as HTMLElement | null;
    if (!node || typeof node.addEventListener !== 'function') return undefined;

    let moved = false;
    const onMove = (event: MouseEvent) => {
      // A drag in flight already owns the value.
      if (draggingRef.current) return;
      const rect = node.getBoundingClientRect();
      const width = rect.width > 0 ? rect.width : sizeRef.current.width;
      const height = rect.height > 0 ? rect.height : sizeRef.current.height;
      moved = true;
      apply(positionToValue(event.clientX - rect.left, event.clientY - rect.top, width, height));
    };
    const onLeave = () => {
      if (!moved || draggingRef.current) return;
      moved = false;
      emitChangeEnd(valueRef.current);
    };
    node.addEventListener('mousemove', onMove);
    node.addEventListener('mouseleave', onLeave);
    return () => {
      node.removeEventListener('mousemove', onMove);
      node.removeEventListener('mouseleave', onLeave);
    };
  }, [trackOnHover, disabled, dragRef, apply, positionToValue, emitChangeEnd]);

  const { adjustableProps, increment, decrement } = useAdjustable({
    value,
    min: 0,
    max: 100,
    step,
    largeStep,
    onChange: apply,
    onChangeEnd: () => emitChangeEnd(valueRef.current),
    label: ariaLabel ?? accessibilityLabel ?? DEFAULT_LABEL,
    valueText: (current) => `${Math.round(current)}%`,
    orientation,
    disabled,
  });

  const [focused, setFocused] = useState(false);
  const handleFocus = useCallback(() => setFocused(true), []);
  const handleBlur = useCallback(() => setFocused(false), []);

  // The value counts from the top when vertical, so Down moves the divider down
  // (a larger value); the shared slider keys treat Up as "more".
  const adjustableKeyDown = adjustableProps.onKeyDown;
  const stepSize = step > 0 ? step : 1;
  const handleKeyDown = useCallback(
    (event: KeyboardEventLike) => {
      if (!horizontal && !disabled && !event.defaultPrevented) {
        const { key, shift } = readKey(event);
        if (key === 'ArrowDown' || key === 'ArrowUp') {
          const amount = shift ? stepSize * 10 : stepSize;
          if (key === 'ArrowDown') increment(amount);
          else decrement(amount);
          event.preventDefault?.();
          return;
        }
      }
      adjustableKeyDown?.(event);
    },
    [horizontal, disabled, stepSize, increment, decrement, adjustableKeyDown]
  );

  const lineColor = resolveLineColor(theme, dividerColor) ?? theme.backgrounds.surface;
  const borderRadius = radius !== undefined ? resolveRadius(theme, radius) : undefined;
  const measured = size.width > 0 && size.height > 0;
  const percent = `${value}%` as DimensionValue;

  const clipStyle = useMemo<ViewStyle>(
    () => (horizontal ? { width: percent, height: '100%' } : { width: '100%', height: percent }),
    [horizontal, percent]
  );

  // The clipped layer keeps the container's size whatever the clip is. Before
  // the first layout (and in static rendering) the same size is expressed
  // relative to the clip itself.
  const contentStyle = useMemo<ViewStyle>(() => {
    if (measured) return { width: size.width, height: size.height };
    const inverse = (value > 0 ? `${10000 / value}%` : '100%') as DimensionValue;
    return horizontal ? { width: inverse, height: '100%' } : { width: '100%', height: inverse };
  }, [measured, size.width, size.height, value, horizontal]);

  const dividerStyle = useMemo<ViewStyle>(
    () =>
      horizontal
        ? { top: 0, bottom: 0, start: percent, width: dividerWidth, marginStart: -dividerWidth / 2 }
        : { start: 0, end: 0, top: percent, height: dividerWidth, marginTop: -dividerWidth / 2 },
    [horizontal, percent, dividerWidth]
  );

  const anchorStyle = useMemo<ViewStyle>(
    () =>
      horizontal
        ? { top: '50%', start: percent, marginTop: -HANDLE_SIZE / 2, marginStart: -HANDLE_SIZE / 2 }
        : { start: '50%', top: percent, marginTop: -HANDLE_SIZE / 2, marginStart: -HANDLE_SIZE / 2 },
    [horizontal, percent]
  );

  const handleState: CompareSliderHandleState = {
    value,
    orientation,
    dragging: isDragging,
    focused,
    disabled,
  };

  const focusColor = theme.states?.focusRing ?? theme.text.primary;
  const gripColor = theme.text.secondary;

  let handleNode: React.ReactNode = null;
  if (typeof handle === 'function') {
    handleNode = handle(handleState);
  } else if (handle !== undefined) {
    handleNode = handle;
  } else if (withHandle) {
    handleNode = (
      <View
        style={[
          styles.handle,
          {
            flexDirection: horizontal ? 'row' : 'column',
            backgroundColor: theme.backgrounds.surface,
            borderColor: theme.backgrounds.borderStrong,
            opacity: disabled ? 0.6 : 1,
          },
        ]}
      >
        {[0, 1, 2].map((index) => (
          <View
            key={index}
            style={[
              styles.grip,
              { backgroundColor: gripColor },
              horizontal ? { width: 2, height: 12 } : { width: 12, height: 2 },
            ]}
          />
        ))}
      </View>
    );
  }

  return (
    <View
      ref={rootRef}
      testID={testID}
      onLayout={handleLayout}
      {...drag.panHandlers}
      style={[
        styles.root,
        borderRadius !== undefined ? { borderRadius } : null,
        spacingStyles,
        drag.surfaceStyle,
        style,
      ]}
    >
      <View style={styles.fill} testID={testID ? `${testID}-after` : undefined}>
        {after}
      </View>

      <View style={[styles.clip, clipStyle]} testID={testID ? `${testID}-before` : undefined}>
        <View style={[styles.clipContent, contentStyle]}>{before}</View>
      </View>

      {dividerWidth > 0 ? (
        <View style={[styles.divider, pointerEventsStyles.none, dividerStyle, { backgroundColor: lineColor }]} />
      ) : null}

      {/*
        The focusable slider. It stays in the tree without a visible handle so
        keyboard and screen-reader users can still move the divider.
      */}
      <View
        accessible
        {...adjustableProps}
        onKeyDown={adjustableProps.onKeyDown ? handleKeyDown : undefined}
        onFocus={handleFocus}
        onBlur={handleBlur}
        testID={testID ? `${testID}-handle` : undefined}
        style={[
          styles.handleAnchor,
          anchorStyle,
          focused
            ? webStyle({ outlineStyle: 'solid', outlineWidth: 2, outlineColor: focusColor, outlineOffset: 2 })
            : webStyle({ outlineStyle: 'none' }),
          { borderRadius: HANDLE_SIZE / 2 },
        ]}
      >
        {handleNode}
      </View>
    </View>
  );
}, { displayName: 'CompareSlider' });

CompareSlider.displayName = 'CompareSlider';
