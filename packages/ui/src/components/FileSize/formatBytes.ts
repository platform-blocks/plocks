export interface FormatBytesOptions {
  /**
   * Maximum number of fraction digits. Trailing zeros are dropped (`1 kB`, not `1.00 kB`).
   * @default 2
   */
  decimals?: number;
  /**
   * Use binary (IEC) units — 1024 bytes per step, `KiB`, `MiB`, … — instead of
   * decimal (SI) units with 1000 bytes per step (`kB`, `MB`, …).
   * @default false
   */
  binary?: boolean;
  /**
   * BCP 47 locale(s) for the number part (decimal separator, grouping). Falls
   * back to the runtime default, then to a plain `1234.56` rendering, when the
   * runtime's `Intl` does not know the locale. Unit names are not translated.
   */
  locale?: string | string[];
  /**
   * `'short'` renders unit symbols (`kB`), `'long'` English unit names (`kilobytes`).
   * @default 'short'
   */
  unitDisplay?: 'short' | 'long';
}

const DECIMAL_SHORT = ['B', 'kB', 'MB', 'GB', 'TB', 'PB', 'EB', 'ZB', 'YB'] as const;
const BINARY_SHORT = ['B', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB', 'EiB', 'ZiB', 'YiB'] as const;
const DECIMAL_LONG = ['byte', 'kilobyte', 'megabyte', 'gigabyte', 'terabyte', 'petabyte', 'exabyte', 'zettabyte', 'yottabyte'] as const;
const BINARY_LONG = ['byte', 'kibibyte', 'mebibyte', 'gibibyte', 'tebibyte', 'pebibyte', 'exbibyte', 'zebibyte', 'yobibyte'] as const;

const MAX_UNIT = DECIMAL_SHORT.length - 1;

type NumberFormatter = (value: number) => string;

const formatterCache = new Map<string, NumberFormatter>();

/**
 * Rounds half away from zero on the decimal representation, the way
 * `Intl.NumberFormat` does: `1.45` → `1.5` at one digit, where
 * `Math.round(1.45 * 10) / 10` and `toFixed(1)` both give `1.4`.
 */
function roundTo(value: number, decimals: number): number {
  const shifted = Number(`${Math.abs(value)}e${decimals}`);
  const rounded = Number(`${Math.round(shifted)}e-${decimals}`);
  if (Number.isNaN(rounded)) {
    // Already in exponent notation (astronomically large): nothing to round.
    return value;
  }
  return value < 0 ? -rounded : rounded;
}

/** `1234.5` with up to `decimals` fraction digits and no padding zeros — no `Intl` needed. */
const plainFormatter = (decimals: number): NumberFormatter => (value) => {
  const fixed = roundTo(value, decimals).toFixed(decimals);
  return fixed.includes('.') ? fixed.replace(/\.?0+$/, '') : fixed;
};

/**
 * A number formatter for `locale`. Hermes builds can ship without `Intl`, or
 * without the data for a given locale (constructing the formatter then throws),
 * so each step falls back: requested locale → runtime default → plain digits.
 */
function getFormatter(locale: string | string[] | undefined, decimals: number): NumberFormatter {
  const key = `${Array.isArray(locale) ? locale.join(',') : locale ?? ''}|${decimals}`;
  const cached = formatterCache.get(key);
  if (cached) return cached;

  let formatter: NumberFormatter | undefined;
  if (typeof Intl !== 'undefined' && typeof Intl.NumberFormat === 'function') {
    const options = { minimumFractionDigits: 0, maximumFractionDigits: decimals };
    for (const candidate of locale === undefined ? [undefined] : [locale, undefined]) {
      try {
        const intl = new Intl.NumberFormat(candidate, options);
        // Probe once: a broken polyfill can construct fine and fail on format.
        if (typeof intl.format(1.5) === 'string') {
          formatter = (value) => intl.format(value);
          break;
        }
      } catch {
        // Unknown locale or missing Intl data — try the next candidate.
      }
    }
  }

  const resolved = formatter ?? plainFormatter(decimals);
  formatterCache.set(key, resolved);
  return resolved;
}

/**
 * Formats a byte count as a human-readable size: `formatBytes(1450)` → `"1.45 kB"`.
 *
 * - Decimal units (1000 per step) by default; `binary: true` switches to 1024 and IEC symbols.
 * - Values past the largest unit stay in it (`YB` / `YiB`) rather than overflowing.
 * - Negative values keep their sign (`-1.5 kB`), useful for deltas.
 * - `NaN` and `±Infinity` are not sizes and render as `0 B`.
 */
export function formatBytes(bytes: number, options: FormatBytesOptions = {}): string {
  const { decimals = 2, binary = false, locale, unitDisplay = 'short' } = options;

  const value = typeof bytes === 'number' && Number.isFinite(bytes) ? bytes : 0;
  const digits = Number.isFinite(decimals) ? Math.min(Math.max(Math.trunc(decimals), 0), 20) : 2;
  const base = binary ? 1024 : 1000;
  const magnitude = Math.abs(value);

  let unit = 0;
  let scaled = magnitude;
  while (scaled >= base && unit < MAX_UNIT) {
    scaled /= base;
    unit += 1;
  }
  // Rounding can reach the next step (999 999 B → "1000 kB"); promote it to "1 MB".
  if (unit < MAX_UNIT && roundTo(scaled, digits) >= base) {
    scaled /= base;
    unit += 1;
  }

  const rounded = roundTo(scaled, digits);
  // A value that rounds to zero carries no sign ("0 B", never "-0 B").
  const signed = value < 0 && rounded !== 0 ? -scaled : scaled;
  const number = getFormatter(locale, digits)(signed);

  if (unitDisplay === 'long') {
    const name = (binary ? BINARY_LONG : DECIMAL_LONG)[unit];
    return `${number} ${rounded === 1 ? name : `${name}s`}`;
  }
  return `${number} ${(binary ? BINARY_SHORT : DECIMAL_SHORT)[unit]}`;
}
