import { getDateFormatter } from '../Calendar/utils';

const TOKENS = /\[([^\]]*)\]|YYYY|yyyy|YY|yy|MMMM|MMM|MM|M|DD|dd|D|d|HH|H|hh|h|mm|ss|A|a/g;
const pad = (value: number) => String(value).padStart(2, '0');

/**
 * Formats `date` with a token string. Tokens: `yyyy` `yy` (or `YYYY` `YY`),
 * `MMMM` `MMM` `MM` `M`, `dd` `d` (or `DD` `D`), `HH` `H` (24-hour), `hh` `h`
 * (12-hour), `mm`, `ss`, `A` / `a` (AM/PM, am/pm). Text in `[brackets]` is
 * copied as is; month names follow `locale`.
 */
export function formatDateTime(date: Date, format: string, locale?: string): string {
  const hours12 = ((date.getHours() + 11) % 12) + 1;
  return format.replace(TOKENS, (token, literal: string | undefined) => {
    if (literal !== undefined) return literal;
    switch (token) {
      case 'YYYY':
      case 'yyyy':
        return String(date.getFullYear()).padStart(4, '0');
      case 'YY':
      case 'yy':
        return pad(date.getFullYear() % 100);
      case 'MMMM':
        return getDateFormatter(locale, { month: 'long' }, 'month-long').format(date);
      case 'MMM':
        return getDateFormatter(locale, { month: 'short' }, 'month-short').format(date);
      case 'MM':
        return pad(date.getMonth() + 1);
      case 'M':
        return String(date.getMonth() + 1);
      case 'DD':
      case 'dd':
        return pad(date.getDate());
      case 'D':
      case 'd':
        return String(date.getDate());
      case 'HH':
        return pad(date.getHours());
      case 'H':
        return String(date.getHours());
      case 'hh':
        return pad(hours12);
      case 'h':
        return String(hours12);
      case 'mm':
        return pad(date.getMinutes());
      case 'ss':
        return pad(date.getSeconds());
      case 'A':
        return date.getHours() >= 12 ? 'PM' : 'AM';
      case 'a':
        return date.getHours() >= 12 ? 'pm' : 'am';
      default:
        return token;
    }
  });
}

/** The default `valueFormat`: `Mar 10, 2026 14:30`, with seconds / AM-PM as configured. */
export function getDefaultValueFormat(timeFormat: 12 | 24, withSeconds: boolean): string {
  const seconds = withSeconds ? ':ss' : '';
  return timeFormat === 12 ? `MMM d, yyyy hh:mm${seconds} A` : `MMM d, yyyy HH:mm${seconds}`;
}
