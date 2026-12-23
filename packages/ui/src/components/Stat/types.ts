import type React from 'react';
import type { TextStyle, ViewStyle } from 'react-native';

import type { BaseProps } from '../../core/types/base';
import type { DurationParts } from '../../hooks/useCountdown/splitDuration';
import type { FormatRollingValueOptions } from '../RollingNumber';

export type StatSize = 'sm' | 'md' | 'lg';
export type StatAlign = 'start' | 'center' | 'end';

/** Number formatting shared by `Stat` and `Stat.Value`. */
export interface StatValueFormatProps
  extends Pick<FormatRollingValueOptions, 'decimalScale' | 'fixedDecimalScale' | 'thousandSeparator'> {
  /** Static text rendered before the value (e.g. `"$"`). */
  prefix?: string;
  /** Static text rendered after the value (e.g. `" ms"`). */
  suffix?: string;
  /**
   * Roll the digits to their new positions when a numeric value changes
   * (rendered through `RollingNumber`, which honours reduced motion). Ignored
   * for string values.
   * @default false
   */
  animate?: boolean;
}

export interface StatProps extends BaseProps<ViewStyle>, StatValueFormatProps {
  /** What the metric measures ("Revenue"). */
  label?: React.ReactNode;
  /**
   * The metric. A number is formatted with `decimalScale`, `fixedDecimalScale`
   * and `thousandSeparator`; a string is rendered as given.
   */
  value?: number | string;
  /**
   * Change against the previous period, in percent. Positive renders an up
   * arrow in the success color, negative a down arrow in the error color, zero
   * a neutral value.
   */
  diff?: number;
  /** Text after the diff ("vs last month"). */
  diffLabel?: React.ReactNode;
  /** Formats the diff. Receives the signed diff; the arrow already shows the direction. @default (diff) => `${Math.abs(diff)}%` (up to two decimals) */
  diffFormat?: (diff: number) => string;
  /**
   * Treat a negative diff as the good direction (error rate, churn, latency):
   * down is colored as success and up as error.
   * @default false
   */
  invertDiff?: boolean;
  /** Icon or other decoration shown beside the label. */
  icon?: React.ReactNode;
  /** Supporting text under the value. */
  description?: React.ReactNode;
  /**
   * Render `Skeleton` placeholders sized like the content instead of the
   * content. Compound parts inside the stat follow it too.
   * @default false
   */
  loading?: boolean;
  /** Scale of the label, value and supporting text. @default 'md' */
  size?: StatSize;
  /** Horizontal arrangement of the content. @default 'start' */
  align?: StatAlign;
  /**
   * What a screen reader announces for the stat. Defaults to a sentence built
   * from the props — "Revenue: $1,234, up 12% vs last month" — when `label`
   * or `value` is set.
   */
  accessibilityLabel?: string;
  /** Compound parts or other content, rendered after the props-based content. */
  children?: React.ReactNode;
}

export interface StatLabelProps extends BaseProps<TextStyle> {
  children?: React.ReactNode;
}

export interface StatValueProps extends BaseProps<TextStyle>, StatValueFormatProps {
  /** The metric. Numbers are formatted; strings render as given. `children` is used when omitted. */
  value?: number | string;
  /** Custom value content, used when `value` is omitted. */
  children?: React.ReactNode;
}

export interface StatDiffProps extends BaseProps<ViewStyle> {
  /** Change in percent; its sign picks the arrow and color. */
  value: number;
  /** Text after the diff ("vs last month"). */
  label?: React.ReactNode;
  /** Formats the diff. @default (diff) => `${Math.abs(diff)}%` (up to two decimals) */
  format?: (diff: number) => string;
  /** Treat a negative diff as the good direction. @default false */
  invert?: boolean;
  /** Replaces the announced text ("up 12% vs last month"). */
  accessibilityLabel?: string;
}

export interface StatDescriptionProps extends BaseProps<TextStyle> {
  children?: React.ReactNode;
}

export interface StatCountdownProps extends BaseProps<ViewStyle> {
  /** What is being counted down to ("Launch in"). */
  label?: React.ReactNode;
  /** Count down to this moment (a `Date` or a timestamp in ms). Takes precedence over `duration`. */
  targetDate?: Date | number;
  /** Count down through this many milliseconds, starting on mount (see `autoStart`). */
  duration?: number;
  /**
   * How the remaining time is written. Tokens: `d`/`dd` days, `h`/`hh` hours,
   * `m`/`mm` minutes, `s`/`ss` seconds (doubled = two digits); other characters
   * are kept. The largest unit present absorbs the ones left out, so
   * `"mm:ss"` shows 90 minutes as `90:00`.
   * @default 'dd:hh:mm:ss'
   */
  format?: string;
  /** How often the displayed time updates, in ms. @default 1000 */
  interval?: number;
  /** Start counting on mount. @default true */
  autoStart?: boolean;
  /** Called once when the countdown reaches zero. */
  onComplete?: () => void;
  /** Shown in place of the time once the countdown has reached zero. Defaults to the zeroed time. */
  completedLabel?: React.ReactNode;
  /**
   * Builds the remaining-time phrase a screen reader announces after the
   * label. It is called with the time left rounded down to the minute, and
   * only when that minute changes, so the countdown is not re-announced on
   * every tick.
   * The default phrase is translated through `useI18n` (`plocks.countdown_*`).
   * @default "2 days, 3 hours, 5 minutes" / "less than a minute"
   */
  getAccessibilityLabel?: (remaining: DurationParts) => string;
  /** Replaces the whole announced text (label and remaining time, or "time is up" at the end). */
  accessibilityLabel?: string;
  /** Style of the time text. */
  valueStyle?: TextStyle;
}
