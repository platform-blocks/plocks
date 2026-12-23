import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import type { LayoutChangeEvent } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import type { SharedValue } from 'react-native-reanimated';

import { a11yProps } from '../../core/accessibility/a11yProps';
import { factory, withStatics } from '../../core/factory';
import { useReducedMotion } from '../../core/motion/useReducedMotion';
import { isWeb } from '../../core/platform/flags';
import { pointerEventsStyles } from '../../core/platform/pointerEvents';
import { webStyle } from '../../core/platform/webStyle';
import { useTheme } from '../../core/theme/ThemeProvider';
import { withAlpha } from '../../core/theme/colorUtils';
import { resolveRadius } from '../../core/theme/tokens';
import { useMergedRef } from '../../core/utils/mergeRefs';
import { extractStyleProps, useStyleProps } from '../../core/utils/spacing';
import { useTilt } from '../../hooks/useTilt/useTilt';
import { resolveLinearGradient } from '../../utils/optionalDependencies';
import type { TiltLayerProps, TiltProps } from './types';

interface TiltContextValue {
  roll: SharedValue<number>;
  tilt: SharedValue<number>;
  /** Degrees at full tilt; 0 when the tilt is switched off. */
  maxRotate: number;
}

const TiltContext = createContext<TiltContextValue | null>(null);

// A reflection is white whatever the color scheme; `glareColor` overrides it.
const DEFAULT_GLARE = '#ffffff';
const SCALE_DURATION = 200;

const styles = StyleSheet.create({
  root: { alignSelf: 'flex-start' },
  glare: { position: 'absolute' },
  fill: { width: '100%', height: '100%' },
});

const finite = (value: number, fallback: number) => (Number.isFinite(value) ? value : fallback);

/** A child of `Tilt` that slides with the tilt, so it appears to float above (or below) the surface. */
export const TiltLayer = factory<{ props: TiltLayerProps; ref: View }>((props, ref) => {
  const { styleProps, otherProps } = extractStyleProps(props);
  const { depth = 0, shift = 0, children, style, testID } = otherProps;
  const spacing = useStyleProps(styleProps);
  const context = useContext(TiltContext);

  const maxRotate = context?.maxRotate ?? 0;
  const lift = finite(depth, 0) * Math.sin((maxRotate * Math.PI) / 180);
  const travelX = lift + finite(typeof shift === 'number' ? shift : shift.x ?? 0, 0);
  const travelY = lift + finite(typeof shift === 'number' ? shift : shift.y ?? 0, 0);
  const roll = context?.roll;
  const tilt = context?.tilt;

  const movement = useAnimatedStyle(
    () => ({
      transform: [
        { translateX: (roll ? roll.value : 0) * travelX },
        { translateY: (tilt ? tilt.value : 0) * travelY },
      ],
    }),
    [roll, tilt, travelX, travelY]
  );

  if (!context || maxRotate === 0) {
    return <View ref={ref} testID={testID} style={[spacing, style]}>{children}</View>;
  }
  return <Animated.View ref={ref} testID={testID} style={[spacing, style, movement]}>{children}</Animated.View>;
}, { displayName: 'Tilt.Layer' });

interface GlareProps {
  roll: SharedValue<number>;
  tilt: SharedValue<number>;
  color: string;
  opacity: number;
  width: number;
  height: number;
  testID?: string;
}

/**
 * A gradient sheet, larger than the surface, that turns to face the pointer and
 * brightens with the tilt.
 */
function Glare({ roll, tilt, color, opacity, width, height, testID }: GlareProps) {
  const side = Math.ceil(Math.hypot(width, height)) * 2;
  const clear = withAlpha(color, 0);
  // Web paints the gradient with CSS; native draws it (see resolveLinearGradient).
  const NativeGradient = isWeb ? null : resolveLinearGradient().LinearGradient;

  const lighting = useAnimatedStyle(
    () => {
      const strength = Math.min(1, Math.sqrt(roll.value * roll.value + tilt.value * tilt.value));
      const angle = (Math.atan2(roll.value, -tilt.value) * 180) / Math.PI;
      return { opacity: strength * opacity, transform: [{ rotate: `${angle}deg` }] };
    },
    [roll, tilt, opacity]
  );

  if (!(width > 0) || !(height > 0)) return null;
  return (
    <Animated.View
      testID={testID}
      style={[
        styles.glare,
        pointerEventsStyles.none,
        { width: side, height: side, left: (width - side) / 2, top: (height - side) / 2 },
        lighting,
      ]}
      {...a11yProps({ hidden: true })}
    >
      {NativeGradient === null ? (
        <View style={[styles.fill, webStyle({ backgroundImage: `linear-gradient(to bottom, ${color} 0%, ${clear} 50%)` })]} />
      ) : (
        <NativeGradient colors={[color, clear]} locations={[0, 0.5]} start={{ x: 0.5, y: 0 }} end={{ x: 0.5, y: 1 }} style={styles.fill} />
      )}
    </Animated.View>
  );
}

const Root = factory<{ props: TiltProps; ref: View }>((props, ref) => {
  const { styleProps, otherProps } = extractStyleProps(props);
  const {
    maxRotate = 15,
    perspective = 800,
    scale = 1,
    withGlare = false,
    glareColor = DEFAULT_GLARE,
    glareOpacity = 0.35,
    trackWindow = false,
    gyroscope = false,
    reset = true,
    radius,
    disabled = false,
    onTiltChange,
    surfaceStyle,
    children,
    style,
    testID,
  } = otherProps;
  const spacing = useStyleProps(styleProps);
  const theme = useTheme();
  const reduced = useReducedMotion();
  const flat = disabled || reduced;

  const { ref: tiltRef, handlers, roll, tilt, active } = useTilt({
    trackWindow,
    gyroscope,
    reset,
    disabled: flat,
    onChange: onTiltChange,
  });
  const mergedRef = useMergedRef<View>(tiltRef, ref);
  const [size, setSize] = useState({ width: 0, height: 0 });

  const degrees = flat ? 0 : finite(maxRotate, 15);
  const distance = perspective > 0 ? perspective : 800;
  const growth = flat ? 0 : finite(scale, 1) - 1;

  const engaged = useSharedValue(0);
  useEffect(() => {
    engaged.value = withTiming(active ? 1 : 0, { duration: SCALE_DURATION });
  }, [active, engaged]);

  const rotation = useAnimatedStyle(
    () => ({
      transform: [
        { perspective: distance },
        // The side under the pointer sinks away from the viewer.
        { rotateX: `${-tilt.value * degrees}deg` },
        { rotateY: `${roll.value * degrees}deg` },
        { scale: 1 + growth * engaged.value },
      ],
    }),
    [roll, tilt, engaged, degrees, distance, growth]
  );

  const context = useMemo<TiltContextValue>(() => ({ roll, tilt, maxRotate: degrees }), [roll, tilt, degrees]);

  const clips = withGlare || radius !== undefined;
  const surface = [
    radius !== undefined ? { borderRadius: resolveRadius(theme, radius) } : null,
    clips ? ({ overflow: 'hidden' } as const) : null,
    surfaceStyle,
  ];
  const onLayout = (event: LayoutChangeEvent) => {
    const { width, height } = event.nativeEvent.layout;
    setSize((prev) => (prev.width === width && prev.height === height ? prev : { width, height }));
  };

  return (
    <View ref={mergedRef} testID={testID} {...handlers} style={[styles.root, spacing, style]}>
      <TiltContext.Provider value={context}>
        {flat ? (
          // Reduced motion or disabled: the same tree, with nothing animated.
          <View testID={testID ? `${testID}-surface` : undefined} style={surface}>{children}</View>
        ) : (
          <Animated.View
            testID={testID ? `${testID}-surface` : undefined}
            onLayout={withGlare ? onLayout : undefined}
            style={[surface, rotation]}
          >
            {children}
            {withGlare ? (
              <Glare
                roll={roll}
                tilt={tilt}
                color={glareColor}
                opacity={Math.max(0, Math.min(1, finite(glareOpacity, 0.35)))}
                width={size.width}
                height={size.height}
                testID={testID ? `${testID}-glare` : undefined}
              />
            ) : null}
          </Animated.View>
        )}
      </TiltContext.Provider>
    </View>
  );
}, { displayName: 'Tilt' });

/**
 * Tilts its content in 3D toward the pointer (and, with `gyroscope`, with the
 * device). The root is a static hit area, so the pointer math does not chase
 * the rotating surface inside it. `Tilt.Layer` children slide with the tilt
 * for a parallax effect. With reduced motion on, the content renders flat.
 */
export const Tilt = withStatics(Root, { Layer: TiltLayer });
