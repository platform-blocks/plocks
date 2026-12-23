import React, { useCallback, useId, useMemo, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';

import { useAdjustable } from '../../core/accessibility/useAdjustable';
import { factory } from '../../core/factory';
import type { DragPoint } from '../../core/gestures/types';
import { isWeb } from '../../core/platform';
import { useDragGesture } from '../../core/gestures/useDragGesture';
import { useLatestCallback } from '../../core/hooks/useLatestCallback';
import { pointerEventsStyles } from '../../core/platform/pointerEvents';
import { webStyle } from '../../core/platform/webStyle';
import { useTheme } from '../../core/theme/ThemeProvider';
import { resolveShadow } from '../../core/theme/tokens';
import { extractStyleProps, useStyleProps } from '../../core/utils/spacing';
import { useControllableState } from '../../hooks/useControllableState';
import { angleFromPoint, hueToColor, normalizeHue, pointOnCircle } from './color';
import type { ColorWheelProps } from './types';

/** Stops of the default spectrum: one every 15°, blended by the arc gradients. */
const SPECTRUM_STOPS = 24;
/** Each arc runs this far (degrees) under the next one so no seam shows between them. */
const ARC_OVERLAP = 0.6;
/** How far inside the ring a press still counts as on it, in px. */
const HIT_SLOP = 12;

const styles = StyleSheet.create({
  // Angles are physical: the wheel never mirrors under RTL. `direction` is a
  // native layout prop; react-native-web rejects it, so web sets `dir` instead.
  root: isWeb ? { position: 'relative' } : { position: 'relative', direction: 'ltr' },
  surface: { position: 'absolute', top: 0, left: 0 },
  thumb: { position: 'absolute', top: 0, left: 0 },
  center: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
});

const fixed = (value: number) => Number(value.toFixed(3));

/**
 * A circular hue selector: a color ring with a thumb at the selected angle.
 * The value is the hue in degrees, clockwise from 12 o'clock.
 *
 * It is a slider to assistive technology (`role="slider"`, 0–360, the angle as
 * its value text) that wraps around: stepping past 359° continues at 0°.
 */
export const ColorWheel = factory<{ props: ColorWheelProps; ref: View }>((props, ref) => {
  const {
    value: valueProp,
    defaultValue,
    onChange,
    onChangeEnd,
    size = 200,
    thickness: thicknessProp = 24,
    thumbSize: thumbSizeProp,
    withThumb = true,
    colors,
    saturation = 100,
    lightness = 50,
    step = 1,
    largeStep = 30,
    disabled = false,
    children,
    accessibilityLabel,
    'aria-label': ariaLabel,
    valueText,
    style,
    testID,
    ...rest
  } = props;

  const theme = useTheme();
  const spacingStyles = useStyleProps(extractStyleProps(rest).styleProps);
  const gradientId = `plocks-color-wheel-${useId().replace(/[^a-zA-Z0-9_-]/g, '')}`;

  const stepSize = step > 0 ? step : 1;
  const largeStepSize = largeStep > 0 ? largeStep : stepSize * 10;

  const [rawValue, setValue] = useControllableState<number>({
    value: valueProp,
    defaultValue,
    finalValue: 0,
    onChange,
  });
  const hue = normalizeHue(rawValue);
  const hueRef = useRef(hue);
  hueRef.current = hue;

  const emitChangeEnd = useLatestCallback(onChangeEnd);

  const apply = useCallback(
    (next: number) => {
      const normalized = normalizeHue(next);
      if (normalized === hueRef.current) return;
      hueRef.current = normalized;
      setValue(normalized);
    },
    [setValue]
  );

  // Geometry. The ring is inset by however much the thumb overhangs it, so the
  // thumb never leaves the `size` box.
  const thickness = Math.max(1, Math.min(thicknessProp, size / 2));
  const thumbSize = Math.max(0, thumbSizeProp ?? thickness + 8);
  const overhang = withThumb ? Math.max(0, (thumbSize - thickness) / 2) : 0;
  const center = size / 2;
  const ringRadius = Math.max(0, center - overhang - thickness / 2);
  const innerRadius = Math.max(0, ringRadius - thickness / 2);

  const stops = useMemo(() => {
    if (colors && colors.length > 0) return colors;
    return Array.from({ length: SPECTRUM_STOPS }, (_, index) =>
      hueToColor((index * 360) / SPECTRUM_STOPS, saturation, lightness)
    );
  }, [colors, saturation, lightness]);

  // One arc per stop, each painted with a linear gradient from its own color to
  // the next stop's, laid along the arc's chord: a conic gradient built from
  // primitives every SVG renderer has.
  const arcs = useMemo(() => {
    if (stops.length < 2 || ringRadius <= 0) return [];
    const sweep = 360 / stops.length;
    return stops.map((color, index) => {
      const from = index * sweep;
      const start = pointOnCircle(center, center, ringRadius, from);
      const end = pointOnCircle(center, center, ringRadius, from + sweep);
      const drawnEnd = pointOnCircle(center, center, ringRadius, from + sweep + ARC_OVERLAP);
      return {
        id: `${gradientId}-${index}`,
        from: color,
        to: stops[(index + 1) % stops.length],
        x1: fixed(start.x),
        y1: fixed(start.y),
        x2: fixed(end.x),
        y2: fixed(end.y),
        d: `M ${fixed(start.x)} ${fixed(start.y)} A ${fixed(ringRadius)} ${fixed(ringRadius)} 0 ${sweep + ARC_OVERLAP > 180 ? 1 : 0} 1 ${fixed(drawnEnd.x)} ${fixed(drawnEnd.y)}`,
      };
    });
  }, [stops, ringRadius, center, gradientId]);

  // A press in the hole belongs to whatever sits there, not to the ring.
  const trackingRef = useRef(false);
  const pointToHue = useCallback(
    (point: DragPoint) => {
      const width = point.width > 0 ? point.width : size;
      const height = point.height > 0 ? point.height : size;
      const angle = angleFromPoint(point.x, point.y, width / 2, height / 2);
      return normalizeHue(Math.round(angle / stepSize) * stepSize);
    },
    [size, stepSize]
  );

  const drag = useDragGesture({
    enabled: !disabled,
    axis: 'both',
    cursor: disabled ? 'default' : 'pointer',
    activeCursor: 'grabbing',
    onStart: (point) => {
      const width = point.width > 0 ? point.width : size;
      const height = point.height > 0 ? point.height : size;
      const distance = Math.hypot(point.x - width / 2, point.y - height / 2);
      trackingRef.current = distance >= innerRadius - HIT_SLOP;
      if (trackingRef.current) apply(pointToHue(point));
    },
    onMove: (point) => {
      if (trackingRef.current) apply(pointToHue(point));
    },
    onEnd: () => {
      if (trackingRef.current) emitChangeEnd(hueRef.current);
      trackingRef.current = false;
    },
    onCancel: () => {
      if (trackingRef.current) emitChangeEnd(hueRef.current);
      trackingRef.current = false;
    },
  });

  const { adjustableProps } = useAdjustable({
    value: hue,
    min: 0,
    max: 360,
    step: stepSize,
    largeStep: largeStepSize,
    onChange: apply,
    onChangeEnd: () => emitChangeEnd(hueRef.current),
    label: ariaLabel ?? accessibilityLabel ?? 'Hue',
    valueText: valueText ?? ((current) => `${Math.round(current)}°`),
    disabled,
    // Clockwise is always "more", whatever the reading direction.
    rtl: false,
    // The wheel has no ends: every nudge wraps. Shift+arrow asks for ten steps;
    // here it moves by `largeStep`, like PageUp / PageDown.
    getNextValue: (current, direction, amount) =>
      normalizeHue(current + direction * (amount === stepSize * 10 ? largeStepSize : amount)),
    // 360° is 0° again, so End stops one step short of a full turn.
    getBoundValue: (bound) => (bound === 'min' ? 0 : normalizeHue(360 - stepSize)),
  });

  const [focused, setFocused] = useState(false);
  const handleFocus = useCallback(() => setFocused(true), []);
  const handleBlur = useCallback(() => setFocused(false), []);

  const thumbPosition = pointOnCircle(center, center, ringRadius, hue);
  const thumbColor = colors && colors.length > 0 ? theme.backgrounds.surface : hueToColor(hue, saturation, lightness);
  const focusColor = theme.states?.focusRing ?? theme.text.primary;
  const holeSize = innerRadius * 2;

  return (
    <View
      ref={ref}
      testID={testID}
      {...(isWeb ? ({ dir: 'ltr' } as object) : null)}
      style={[styles.root, { width: size, height: size, opacity: disabled ? 0.5 : 1 }, spacingStyles, style]}
    >
      <View
        ref={drag.ref}
        onLayout={drag.onLayout}
        {...drag.panHandlers}
        accessible
        {...adjustableProps}
        onFocus={handleFocus}
        onBlur={handleBlur}
        testID={testID ? `${testID}-surface` : undefined}
        style={[
          styles.surface,
          { width: size, height: size, borderRadius: size / 2 },
          drag.surfaceStyle,
          focused
            ? webStyle({ outlineStyle: 'solid', outlineWidth: 2, outlineColor: focusColor, outlineOffset: 2 })
            : webStyle({ outlineStyle: 'none' }),
        ]}
      >
        <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
          {arcs.length > 0 ? (
            <>
              <Defs>
                {arcs.map((arc) => (
                  <LinearGradient
                    key={arc.id}
                    id={arc.id}
                    gradientUnits="userSpaceOnUse"
                    x1={arc.x1}
                    y1={arc.y1}
                    x2={arc.x2}
                    y2={arc.y2}
                  >
                    <Stop offset="0" stopColor={arc.from} />
                    <Stop offset="1" stopColor={arc.to} />
                  </LinearGradient>
                ))}
              </Defs>
              {arcs.map((arc) => (
                <Path key={arc.id} d={arc.d} stroke={`url(#${arc.id})`} strokeWidth={thickness} fill="none" />
              ))}
            </>
          ) : (
            <Circle cx={center} cy={center} r={ringRadius} stroke={stops[0]} strokeWidth={thickness} fill="none" />
          )}
        </Svg>

        {withThumb && thumbSize > 0 ? (
          <View
            testID={testID ? `${testID}-thumb` : undefined}
            style={[
              styles.thumb,
              pointerEventsStyles.none,
              resolveShadow(theme, 'sm'),
              {
                width: thumbSize,
                height: thumbSize,
                borderRadius: thumbSize / 2,
                borderWidth: Math.max(2, Math.round(thumbSize / 8)),
                borderColor: theme.backgrounds.surface,
                backgroundColor: thumbColor,
                transform: [
                  { translateX: fixed(thumbPosition.x - thumbSize / 2) },
                  { translateY: fixed(thumbPosition.y - thumbSize / 2) },
                ],
              },
            ]}
          />
        ) : null}
      </View>

      {children != null && holeSize > 0 ? (
        <View
          style={[
            styles.center,
            pointerEventsStyles.boxNone,
            { top: center - innerRadius, left: center - innerRadius, width: holeSize, height: holeSize },
          ]}
        >
          {children}
        </View>
      ) : null}
    </View>
  );
}, { displayName: 'ColorWheel' });

ColorWheel.displayName = 'ColorWheel';
