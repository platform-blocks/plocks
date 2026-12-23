export interface DurationParts {
  /** Whole days. */
  days: number;
  /** Hours left after whole days, 0 to 23. */
  hours: number;
  /** Minutes left after whole hours, 0 to 59. */
  minutes: number;
  /** Seconds left after whole minutes, 0 to 59. */
  seconds: number;
  /** Milliseconds left after whole seconds, 0 to 999. */
  milliseconds: number;
}

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/**
 * Splits a duration in milliseconds into days, hours, minutes, seconds and
 * milliseconds. Negative and non-finite input counts as 0; fractions of a
 * millisecond are dropped.
 *
 * @example
 * splitDuration(90_061_001); // { days: 1, hours: 1, minutes: 1, seconds: 1, milliseconds: 1 }
 */
export function splitDuration(ms: number): DurationParts {
  const total = Number.isFinite(ms) ? Math.max(0, Math.floor(ms)) : 0;
  return {
    days: Math.floor(total / DAY),
    hours: Math.floor(total / HOUR) % 24,
    minutes: Math.floor(total / MINUTE) % 60,
    seconds: Math.floor(total / SECOND) % 60,
    milliseconds: total % SECOND,
  };
}
