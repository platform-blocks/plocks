import { splitDuration } from '../../hooks/useCountdown/splitDuration';
import type { TimerFormat, TimerSegmentType } from './types';

const HOUR = 3_600_000;

interface TimeParts {
  hours: number;
  minutes: number;
  seconds: number;
  milliseconds: number;
}

/**
 * Picks the concrete layout for `auto`: `hh:mm:ss` when `total` (a countdown's
 * duration, or a stopwatch's current value) is an hour or more.
 */
export function resolveTimerFormat(format: TimerFormat, total: number): Exclude<TimerFormat, 'auto'> {
  if (format !== 'auto') return format;
  return total >= HOUR ? 'hh:mm:ss' : 'mm:ss';
}

/**
 * The number a segment shows. In layouts without an hours segment the minutes
 * absorb the hours, so 90 minutes reads `90:00` rather than `30:00`.
 */
export function timerSegmentValue(type: TimerSegmentType, parts: TimeParts, absorbHours = false): number {
  switch (type) {
    case 'hours': return parts.hours;
    case 'minutes': return absorbHours ? parts.hours * 60 + parts.minutes : parts.minutes;
    case 'seconds': return parts.seconds;
    case 'centiseconds': return Math.floor(parts.milliseconds / 10);
    default: return parts.milliseconds;
  }
}

const unit = (count: number, name: string) => `${count} ${name}${count === 1 ? '' : 's'}`;

/**
 * An English screen-reader phrase for a time, to the second:
 * `formatTimerLabel(90_000, true)` is "1 minute 30 seconds remaining".
 */
export function formatTimerLabel(ms: number, countdown: boolean): string {
  const parts = splitDuration(ms);
  const hours = parts.days * 24 + parts.hours;
  const words: string[] = [];
  if (hours) words.push(unit(hours, 'hour'));
  if (parts.minutes) words.push(unit(parts.minutes, 'minute'));
  if (parts.seconds || !words.length) words.push(unit(parts.seconds, 'second'));
  return `${words.join(' ')} ${countdown ? 'remaining' : 'elapsed'}`;
}
