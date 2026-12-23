import type React from 'react';
import type { StyleProp, TextStyle, ViewStyle } from 'react-native';

import type { BaseProps } from '../../core/types/base';
import type { UseTimerOptions, UseTimerReturn } from '../../hooks/useTimer';
import type { ButtonProps } from '../Button/types';
import type { TextProps } from '../Text';

/**
 * How the default readout is laid out. `auto` is `mm:ss`, or `hh:mm:ss` once
 * the duration is an hour or more; `mm:ss.cs` adds centiseconds (pair it with
 * `interval={10}`).
 */
export type TimerFormat = 'auto' | 'hh:mm:ss' | 'mm:ss' | 'mm:ss.cs';

export type TimerSegmentType = 'hours' | 'minutes' | 'seconds' | 'milliseconds' | 'centiseconds';

export type TimerControlAction = 'start' | 'pause' | 'resume' | 'restart' | 'reset' | 'toggle';

/** The Text typography props a Timer hands down to its segments and separators. */
export type TimerTypographyProps = Pick<TextProps, 'size' | 'c' | 'fw' | 'ff' | 'lts' | 'lh' | 'tt' | 'fs' | 'td' | 'ta'>;

export interface TimerProps extends BaseProps<ViewStyle>, TimerTypographyProps, UseTimerOptions {
  /**
   * A `useTimer()` instance owned by the parent, which can then start, pause
   * and read the timer itself. When set, the component does not run a timer of
   * its own: `startMs`, `autoStart` and `interval` are ignored (give them to
   * your `useTimer` call), and `onComplete` still fires when that timer completes.
   */
  timer?: UseTimerReturn;
  /**
   * Layout of the default readout (ignored when `children` are given).
   * @default 'auto'
   */
  format?: TimerFormat;
  /**
   * Roll each digit to its new value through `RollingNumber`. Snaps under a
   * reduced-motion preference.
   * @default false
   */
  animate?: boolean;
  /**
   * A custom layout built from `Timer.Segment`, `Timer.Separator` and
   * `Timer.Control`. Without children the default readout renders in a row; with
   * children the root adds no layout of its own.
   */
  children?: React.ReactNode;
  /**
   * Screen-reader label: a string, or a function of the timer for a translated
   * one. Defaults to an English phrase such as "1 minute 30 seconds remaining".
   * It is never announced on its own tick by tick.
   */
  accessibilityLabel?: string | ((timer: TimerContextValue) => string);
  /**
   * Announced once to screen readers when a countdown completes. Pass `''` to
   * stay silent.
   * @default 'Timer complete' (i18n key `plocks.timer_complete`)
   */
  completeLabel?: string;
  /** Style applied to every segment and separator glyph. */
  textStyle?: StyleProp<TextStyle>;
}

export interface TimerSegmentProps extends Omit<TextProps, 'children' | 'value' | 'tx' | 'txParams'> {
  /** Which part of the time to show. `hours` is not wrapped at 24; `centiseconds` is 0 to 99. */
  type: TimerSegmentType;
  /**
   * Minimum number of digits, padded with leading zeros.
   * @default 2 (3 for `milliseconds`)
   */
  pad?: number;
}

export interface TimerSeparatorProps extends Omit<TextProps, 'value' | 'tx' | 'txParams'> {
  /**
   * The separator glyph.
   * @default ':'
   */
  children?: React.ReactNode;
}

export interface TimerControlProps extends Omit<ButtonProps, 'children' | 'onPress' | 'title'> {
  /**
   * What pressing the control does. `toggle` pauses a running timer and starts
   * or resumes it otherwise. The control is disabled while its action does not
   * apply: `start` while running, `pause` unless running, `resume` unless
   * paused, `reset` while idle.
   */
  action: TimerControlAction;
  /**
   * A single pressable element (anything taking `onPress` and `disabled`) to
   * use instead of the default Button. Its own `onPress` runs first. The other
   * Button props on `Timer.Control` only apply to the default Button.
   */
  children?: React.ReactElement;
}

/** What `useTimerContext()` returns: the timer plus what the component knows about it. */
export interface TimerContextValue extends UseTimerReturn {
  /** Whether the timer counts down. */
  countdown: boolean;
  /** A countdown's full duration in ms; 0 for a stopwatch. */
  duration: number;
}
