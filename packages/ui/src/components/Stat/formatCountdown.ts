import { splitDuration } from '../../hooks/useCountdown/splitDuration';

const SECOND = 1000;
const MINUTE = 60 * SECOND;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

const TOKEN = /dd|d|hh|h|mm|m|ss|s/g;

const pad = (value: number) => (value < 10 ? `0${value}` : String(value));

/**
 * Formats a remaining time with the tokens `d`/`dd` (days), `h`/`hh` (hours),
 * `m`/`mm` (minutes) and `s`/`ss` (seconds); the doubled form pads to two
 * digits and everything else is copied as written. The largest unit in the
 * format absorbs the larger ones it leaves out: 25 hours is `25:00:00` with
 * `"hh:mm:ss"` and `01:01:00:00` with `"dd:hh:mm:ss"`.
 */
export function formatCountdown(ms: number, format: string): string {
  const total = Number.isFinite(ms) ? Math.max(0, Math.floor(ms)) : 0;
  const parts = splitDuration(total);
  const hasDays = /d/.test(format);
  const hasHours = /h/.test(format);
  const hasMinutes = /m/.test(format);
  const values = {
    d: parts.days,
    h: hasDays ? parts.hours : Math.floor(total / HOUR),
    m: hasDays || hasHours ? parts.minutes : Math.floor(total / MINUTE),
    s: hasDays || hasHours || hasMinutes ? parts.seconds : Math.floor(total / SECOND),
  };
  return format.replace(TOKEN, (token) => {
    const value = values[token[0] as keyof typeof values];
    return token.length === 2 ? pad(value) : String(value);
  });
}

/** `useI18n().t`, or anything shaped like it. */
type Translate = (key: string, params?: Record<string, unknown>) => string;

const ENGLISH: Record<string, [one: string, other: string]> = {
  'plocks.countdown_days': ['day', 'days'],
  'plocks.countdown_hours': ['hour', 'hours'],
  'plocks.countdown_minutes': ['minute', 'minutes'],
};
// Plain English, for callers outside React; components pass `useI18n().t`.
const english: Translate = (key, params) => {
  const unit = ENGLISH[key];
  if (unit) return `${String(params?.count)} ${unit[params?.count === 1 ? 0 : 1]}`;
  return key === 'plocks.countdown_separator' ? ', ' : 'less than a minute';
};

/**
 * The remaining time as a phrase for screen readers, to the minute:
 * "2 days, 3 hours, 5 minutes". Anything under a minute is "less than a minute".
 * Pass `t` from `useI18n()` to get the phrase in the active locale (keys
 * `plocks.countdown_days` / `_hours` / `_minutes` with plural forms,
 * `plocks.countdown_separator` and `plocks.countdown_less_than_minute`).
 */
export function describeCountdown(ms: number, t: Translate = english): string {
  const total = Number.isFinite(ms) ? Math.max(0, ms) : 0;
  if (total < MINUTE) return t('plocks.countdown_less_than_minute');
  const { days, hours, minutes } = splitDuration(Math.floor(total / MINUTE) * MINUTE);
  return [
    days > 0 ? t('plocks.countdown_days', { count: days }) : undefined,
    hours > 0 ? t('plocks.countdown_hours', { count: hours }) : undefined,
    minutes > 0 ? t('plocks.countdown_minutes', { count: minutes }) : undefined,
  ].filter(Boolean).join(t('plocks.countdown_separator'));
}

export { DAY as COUNTDOWN_DAY, MINUTE as COUNTDOWN_MINUTE };
