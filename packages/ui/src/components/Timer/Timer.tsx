import React, { createContext, useContext, useEffect, useMemo, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import type { StyleProp, TextStyle } from 'react-native';

import { a11yProps } from '../../core/accessibility/a11yProps';
import { announce } from '../../core/accessibility/announce';
import { factory, withStatics } from '../../core/factory';
import { useLatestCallback } from '../../core/hooks/useLatestCallback';
import { useI18n } from '../../core/i18n';
import { isNative } from '../../core/platform/flags';
import { extractStyleProps, useStyleProps } from '../../core/utils/spacing';
import { useTimer } from '../../hooks/useTimer';
import type { UseTimerReturn } from '../../hooks/useTimer';
import { Button } from '../Button/Button';
import { RollingNumber } from '../RollingNumber';
import type { RollingNumberProps } from '../RollingNumber';
import { Text } from '../Text';
import { formatTimerLabel, resolveTimerFormat, timerSegmentValue } from './formatTimer';
import type {
  TimerContextValue,
  TimerControlAction,
  TimerControlProps,
  TimerProps,
  TimerSegmentProps,
  TimerSeparatorProps,
  TimerTypographyProps,
} from './types';

/** How long a digit takes to roll with `animate`; well under the one-second tick. */
const ROLL_DURATION = 300;

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center' },
  // Fixed-width figures, so the readout does not jitter as digits change.
  tabular: { fontVariant: ['tabular-nums'] },
});

/** What the root hands its parts besides the timer itself. */
interface TimerPartsValue {
  typography: TimerTypographyProps;
  textStyle?: StyleProp<TextStyle>;
  animate: boolean;
  /** The default `mm:ss` readouts have no hours segment, so minutes carry them. */
  absorbHours: boolean;
}

const TimerContext = createContext<TimerContextValue | null>(null);
const TimerPartsContext = createContext<TimerPartsValue>({ typography: {}, animate: false, absorbHours: false });

/**
 * The timer of the nearest `Timer`: everything `useTimer` returns, plus
 * `countdown` and `duration`. Throws outside a `Timer`.
 */
export function useTimerContext(): TimerContextValue {
  const context = useContext(TimerContext);
  if (!context) throw new Error('Timer.Segment, Timer.Separator, Timer.Control and useTimerContext must be used inside <Timer>.');
  return context;
}

interface RollingSegmentProps extends Omit<TimerSegmentProps, 'type' | 'pad'> {
  text: string;
  countdown: boolean;
}

/** A segment drawn as one RollingNumber per digit, so leading zeros survive. */
const RollingSegment = React.forwardRef<View, RollingSegmentProps>(function RollingSegment(props, ref) {
  const { styleProps, otherProps } = extractStyleProps(props);
  const { text, countdown, size, c, fw, ff, lts, fs, tt, td, style, testID } = otherProps;
  const spacing = useStyleProps(styleProps);
  const glyphStyle = useMemo<StyleProp<TextStyle>>(
    () => [{ letterSpacing: lts, fontStyle: fs, textTransform: tt, textDecorationLine: td }, style],
    [lts, fs, tt, td, style]
  );
  const digits = text.split('');

  return (
    <View
      ref={ref}
      testID={testID}
      style={[styles.row, spacing]}
      {...(isNative ? a11yProps({ accessible: true, label: text }) : null)}
    >
      {digits.map((digit, index) => (
        <RollingNumber
          // Keyed by place from the right, so a column keeps its identity when the number grows a digit.
          key={digits.length - index}
          value={Number(digit)}
          // A countdown's digits always roll down (0 → 9 is one step back), a stopwatch's up.
          trend={countdown ? -1 : 1}
          transitionDuration={ROLL_DURATION}
          size={size}
          c={c}
          fw={fw as RollingNumberProps['fw']}
          ff={ff}
          textStyle={glyphStyle}
        />
      ))}
    </View>
  );
});

/** One part of the time (`hours`, `minutes`, `seconds`, ...), zero-padded. */
export const TimerSegment = factory<{ props: TimerSegmentProps; ref: View }>((props, ref) => {
  const { type, pad, style, ...rest } = props;
  const timer = useTimerContext();
  const { typography, textStyle, animate, absorbHours } = useContext(TimerPartsContext);

  const value = timerSegmentValue(type, timer, absorbHours);
  const text = String(value).padStart(pad ?? (type === 'milliseconds' ? 3 : 2), '0');

  if (animate) {
    return <RollingSegment ref={ref} {...typography} {...rest} style={[textStyle, style]} text={text} countdown={timer.countdown} />;
  }
  return (
    <Text ref={ref as never} {...typography} {...rest} style={[styles.tabular, textStyle, style]}>
      {text}
    </Text>
  );
}, { displayName: 'Timer.Segment' });

/** The glyph between two segments; `:` by default. */
export const TimerSeparator = factory<{ props: TimerSeparatorProps; ref: View }>((props, ref) => {
  const { children = ':', style, ...rest } = props;
  const { typography, textStyle } = useContext(TimerPartsContext);
  return (
    <Text ref={ref as never} {...typography} {...rest} style={[styles.tabular, textStyle, style]}>
      {children}
    </Text>
  );
}, { displayName: 'Timer.Separator' });

type ConcreteAction = Exclude<TimerControlAction, 'toggle'>;

const CONTROL_LABELS: Record<ConcreteAction, string> = {
  start: 'Start',
  pause: 'Pause',
  resume: 'Resume',
  restart: 'Restart',
  reset: 'Reset',
};

function actionApplies(action: ConcreteAction, status: UseTimerReturn['status']): boolean {
  switch (action) {
    case 'start': return status !== 'running';
    case 'pause': return status === 'running';
    case 'resume': return status === 'paused';
    case 'reset': return status !== 'idle';
    default: return true;
  }
}

interface PressableChildProps {
  onPress?: (...args: unknown[]) => void;
  disabled?: boolean;
}

/**
 * A button bound to one timer action. Wraps a single pressable child, or
 * renders a Button labelled with the action.
 */
export const TimerControl = factory<{ props: TimerControlProps; ref: View }>((props, ref) => {
  const { action, children, disabled, ...buttonProps } = props;
  const timer = useTimerContext();
  const { t, hasKey } = useI18n();

  const { status } = timer;
  const resolved: ConcreteAction = action !== 'toggle'
    ? action
    : status === 'running' ? 'pause' : status === 'paused' ? 'resume' : 'start';
  const run = timer[resolved];
  const isDisabled = Boolean(disabled) || !actionApplies(resolved, status);

  if (children) {
    const child = React.Children.only(children) as React.ReactElement<PressableChildProps>;
    return React.cloneElement(child, {
      onPress: (...args: unknown[]) => {
        child.props.onPress?.(...args);
        run();
      },
      disabled: Boolean(child.props.disabled) || isDisabled,
    });
  }

  const key = `plocks.timer_${resolved}`;
  return (
    <Button ref={ref} {...buttonProps} onPress={run} disabled={isDisabled}>
      {hasKey(key) ? t(key) : CONTROL_LABELS[resolved]}
    </Button>
  );
}, { displayName: 'Timer.Control' });

const Root = factory<{ props: TimerProps; ref: View }>((props, ref) => {
  const { styleProps, otherProps } = extractStyleProps(props);
  const {
    timer: externalTimer,
    countdown = false,
    startMs,
    autoStart,
    interval,
    onComplete,
    format = 'auto',
    animate = false,
    children,
    accessibilityLabel,
    completeLabel,
    textStyle,
    size, c, fw, ff, lts, lh, tt, fs, td, ta,
    style,
    testID,
  } = otherProps;

  const spacing = useStyleProps(styleProps);
  const { t, hasKey } = useI18n();
  const hasExternal = externalTimer != null;

  // Hooks cannot be conditional, so the component's own timer always exists; it
  // simply never starts while a parent's timer is in charge.
  const ownTimer = useTimer({
    countdown,
    startMs,
    interval,
    autoStart: hasExternal ? false : autoStart,
    onComplete: hasExternal ? undefined : onComplete,
  });
  const timer = externalTimer ?? ownTimer;

  // A parent's timer says nothing about its mode directly, but only countdowns
  // have time remaining or ever complete.
  const isCountdown = hasExternal ? countdown || timer.remaining > 0 || timer.status === 'completed' : countdown;
  const duration = isCountdown ? timer.elapsed + timer.remaining : 0;

  const context = useMemo<TimerContextValue>(
    () => ({ ...timer, countdown: isCountdown, duration }),
    [timer, isCountdown, duration]
  );

  const resolvedFormat = resolveTimerFormat(format, isCountdown ? duration : timer.value);
  const parts = useMemo<TimerPartsValue>(
    () => ({
      typography: { size, c, fw, ff, lts, lh, tt, fs, td, ta },
      textStyle,
      animate,
      absorbHours: children == null && resolvedFormat !== 'hh:mm:ss',
    }),
    [size, c, fw, ff, lts, lh, tt, fs, td, ta, textStyle, animate, children, resolvedFormat]
  );

  // Announce completion once per run. Ticks are never announced: the root is
  // `aria-live="off"`, and only its label carries the time.
  const notifyComplete = useLatestCallback(() => {
    if (hasExternal) onComplete?.();
    const key = 'plocks.timer_complete';
    announce(completeLabel ?? (hasKey(key) ? t(key) : 'Timer complete'));
  });
  const previousStatus = useRef(timer.status);
  useEffect(() => {
    const previous = previousStatus.current;
    previousStatus.current = timer.status;
    if (timer.status === 'completed' && previous !== 'completed') notifyComplete();
  }, [timer.status, notifyComplete]);

  // To the second: the label must not change on every centisecond tick.
  const wholeSeconds = Math.floor(timer.value / 1000);
  const defaultLabel = useMemo(() => formatTimerLabel(wholeSeconds * 1000, isCountdown), [wholeSeconds, isCountdown]);
  const label = typeof accessibilityLabel === 'function'
    ? accessibilityLabel(context)
    : accessibilityLabel ?? defaultLabel;

  return (
    <TimerContext.Provider value={context}>
      <TimerPartsContext.Provider value={parts}>
        <View
          ref={ref}
          testID={testID}
          style={[children == null ? styles.row : null, spacing, style]}
          {...a11yProps({
            role: 'timer',
            label,
            live: 'off',
            // Native: the default readout is one node read as its label. A custom
            // layout stays ungrouped so the controls inside it remain reachable.
            ...(isNative && children == null ? { accessible: true } : null),
          })}
          {...(isNative ? { accessibilityRole: 'timer' as const } : null)}
        >
          {children ?? (
            <>
              {resolvedFormat === 'hh:mm:ss' ? (
                <>
                  <TimerSegment type="hours" />
                  <TimerSeparator />
                </>
              ) : null}
              <TimerSegment type="minutes" />
              <TimerSeparator />
              <TimerSegment type="seconds" />
              {resolvedFormat === 'mm:ss.cs' ? (
                <>
                  <TimerSeparator>.</TimerSeparator>
                  <TimerSegment type="centiseconds" />
                </>
              ) : null}
            </>
          )}
        </View>
      </TimerPartsContext.Provider>
    </TimerContext.Provider>
  );
}, { displayName: 'Timer' });

/**
 * A countdown or stopwatch readout: the visual layer over `useTimer`.
 *
 * On its own it renders `MM:SS` (or `HH:MM:SS`) in tabular figures. Give it
 * children to build a custom layout from `Timer.Segment`, `Timer.Separator` and
 * `Timer.Control`, or pass a parent-owned `useTimer()` instance as `timer` to
 * drive it from outside.
 *
 * The root is a `timer` that does not announce its ticks; its label reads the
 * time to the second, and a completed countdown is announced once.
 */
export const Timer = withStatics(Root, {
  Segment: TimerSegment,
  Separator: TimerSeparator,
  Control: TimerControl,
});
