/**
 * Palette generation in OKLCH.
 *
 * Shades are spaced in OKLCH, where equal lightness steps look equal across
 * hues (a yellow and a blue at the same index read equally light), then written
 * out as hex: React Native style values are not guaranteed to accept `oklch()`,
 * and the contrast helpers in `colorUtils` measure literal colors.
 */
import { normalizeHex } from './colorUtils';

/** Lightness 0–1, chroma 0–~0.4, hue in degrees 0–360. */
export interface OklchColor {
  l: number;
  c: number;
  h: number;
}

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

const toLinear = (channel: number) => {
  const v = channel / 255;
  return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
};

const fromLinear = (v: number) => (v <= 0.0031308 ? 12.92 * v : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);

/** Converts a hex color to OKLCH. Returns `null` for anything but 3/6-digit hex. */
export function hexToOklch(input: string): OklchColor | null {
  const hex = normalizeHex(input);
  if (!hex) return null;
  const value = hex.slice(1);
  const r = toLinear(parseInt(value.slice(0, 2), 16));
  const g = toLinear(parseInt(value.slice(2, 4), 16));
  const b = toLinear(parseInt(value.slice(4, 6), 16));

  const l_ = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m_ = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s_ = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);

  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const A = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const B = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;

  const c = Math.sqrt(A * A + B * B);
  let h = (Math.atan2(B, A) * 180) / Math.PI;
  if (h < 0) h += 360;
  return { l: L, c, h: c < 1e-6 ? 0 : h };
}

function oklchToLinearRgb({ l, c, h }: OklchColor): [number, number, number] {
  const rad = (h * Math.PI) / 180;
  const A = c * Math.cos(rad);
  const B = c * Math.sin(rad);

  const l_ = l + 0.3963377774 * A + 0.2158037573 * B;
  const m_ = l - 0.1055613458 * A - 0.0638541728 * B;
  const s_ = l - 0.0894841775 * A - 1.291485548 * B;

  const L3 = l_ * l_ * l_;
  const M3 = m_ * m_ * m_;
  const S3 = s_ * s_ * s_;

  return [
    4.0767416621 * L3 - 3.3077115913 * M3 + 0.2309699292 * S3,
    -1.2684380046 * L3 + 2.6097574011 * M3 - 0.3413193965 * S3,
    -0.0041960863 * L3 - 0.7034186147 * M3 + 1.707614701 * S3,
  ];
}

const inGamut = (rgb: [number, number, number]) => rgb.every((v) => v >= -0.0005 && v <= 1.0005);

/**
 * Converts OKLCH to hex. A color outside sRGB keeps its lightness and hue and
 * gives up chroma until it fits, so a requested shade never shifts hue.
 */
export function oklchToHex(color: OklchColor): string {
  const l = clamp01(color.l);
  const h = ((color.h % 360) + 360) % 360;
  let c = Math.max(0, color.c);
  let rgb = oklchToLinearRgb({ l, c, h });
  if (!inGamut(rgb)) {
    let low = 0;
    let high = c;
    for (let i = 0; i < 20; i++) {
      const mid = (low + high) / 2;
      if (inGamut(oklchToLinearRgb({ l, c: mid, h }))) low = mid;
      else high = mid;
    }
    c = low;
    rgb = oklchToLinearRgb({ l, c, h });
  }
  const channel = (v: number) =>
    Math.round(clamp01(fromLinear(clamp01(v))) * 255)
      .toString(16)
      .padStart(2, '0');
  return `#${channel(rgb[0])}${channel(rgb[1])}${channel(rgb[2])}`.toUpperCase();
}

export interface GenerateColorsOptions {
  /**
   * Index (0–9) the input color occupies in the result. The color is kept
   * exactly at this index.
   * @default 5
   */
  baseShade?: number;
  /**
   * Degrees the hue drifts across the ramp: positive rotates the far (high
   * contrast) end clockwise and the near end counter-clockwise. A few degrees
   * keep long ramps from looking flat.
   * @default 0
   */
  hueShift?: number;
  /**
   * Which scheme the ramp is for. Light ramps run lightest → darkest; dark
   * ramps run darkest → lightest, so a higher index always means more contrast
   * against the page.
   * @default 'light'
   */
  scheme?: 'light' | 'dark';
}

const NEAR_END = { light: 0.975, dark: 0.2 };
const FAR_END = { light: 0.24, dark: 0.97 };

/**
 * Builds a 10-shade palette around one color, spacing the shades evenly in
 * OKLCH lightness.
 *
 * ```ts
 * createTheme({ colors: { primary: generateColors('#375EAC') } });
 * generateColors('#375EAC', { scheme: 'dark', hueShift: 8 });
 * ```
 *
 * Throws for anything that is not a 3- or 6-digit hex color.
 */
export function generateColors(base: string, options: GenerateColorsOptions = {}): string[] {
  const { hueShift = 0, scheme = 'light' } = options;
  const baseShade = Math.min(9, Math.max(0, Math.round(options.baseShade ?? 5)));
  const origin = hexToOklch(base);
  const hex = normalizeHex(base);
  if (!origin || !hex) {
    throw new Error(`generateColors: expected a hex color, received "${base}".`);
  }

  // Keep the ends on the correct side of the base even for a very light or
  // very dark input.
  const near =
    scheme === 'light' ? Math.max(NEAR_END.light, origin.l + 0.02) : Math.min(NEAR_END.dark, origin.l - 0.02);
  const far =
    scheme === 'light' ? Math.min(FAR_END.light, origin.l - 0.02) : Math.max(FAR_END.dark, origin.l + 0.02);

  const shades: string[] = [];
  for (let index = 0; index < 10; index++) {
    if (index === baseShade) {
      shades.push(hex.toUpperCase());
      continue;
    }
    const before = index < baseShade;
    // 0 at the base, 1 at the end of its side.
    const t = before ? (baseShade - index) / Math.max(1, baseShade) : (index - baseShade) / Math.max(1, 9 - baseShade);
    const l = origin.l + ((before ? near : far) - origin.l) * t;
    // Tints fade toward the page; the far side keeps more color so text shades stay on-brand.
    const chromaScale = before ? 1 - 0.9 * Math.pow(t, 0.85) : 1 - 0.45 * t;
    const h = origin.h + hueShift * (before ? -t : t);
    shades.push(oklchToHex({ l: clamp01(l), c: origin.c * chromaScale, h }));
  }
  return shades;
}

/** `generateColors` for both schemes: `{ light, dark }`, ready for a theme pair. */
export function generateColorPair(
  base: string,
  options: Omit<GenerateColorsOptions, 'scheme'> = {}
): { light: string[]; dark: string[] } {
  return {
    light: generateColors(base, { ...options, scheme: 'light' }),
    dark: generateColors(base, { ...options, scheme: 'dark' }),
  };
}

/** Mixes two hex colors in OKLab; `amount` 0 returns `a`, 1 returns `b`. */
export function mixColors(a: string, b: string, amount: number): string {
  const from = hexToOklch(a);
  const to = hexToOklch(b);
  if (!from || !to) return a;
  const t = clamp01(amount);
  const rad = (deg: number) => (deg * Math.PI) / 180;
  const ax = from.c * Math.cos(rad(from.h));
  const ay = from.c * Math.sin(rad(from.h));
  const bx = to.c * Math.cos(rad(to.h));
  const by = to.c * Math.sin(rad(to.h));
  const x = ax + (bx - ax) * t;
  const y = ay + (by - ay) * t;
  let h = (Math.atan2(y, x) * 180) / Math.PI;
  if (h < 0) h += 360;
  return oklchToHex({ l: from.l + (to.l - from.l) * t, c: Math.sqrt(x * x + y * y), h });
}

/**
 * Tints a neutral palette toward a brand color, keeping every shade's
 * lightness (so contrast is unchanged). Middle shades take the most color and
 * the two ends the least, which is where a tint is most visible without making
 * the page or the text look colored.
 *
 * ```ts
 * createTheme({ colors: { gray: tintColors(theme.colors.gray, '#375EAC', 0.15) } });
 * ```
 *
 * @param amount 0–1; around 0.1–0.2 reads as a "cool" or "warm" gray.
 */
export function tintColors(palette: readonly string[], color: string, amount: number = 0.15): string[] {
  const tint = hexToOklch(color);
  if (!tint) return [...palette];
  const strength = clamp01(amount);
  const last = Math.max(1, palette.length - 1);
  return palette.map((shade, index) => {
    const current = hexToOklch(shade);
    if (!current) return shade;
    // 0.35 at the ends → 1 in the middle.
    const weight = 0.35 + 0.65 * Math.sin((index / last) * Math.PI);
    const c = current.c + tint.c * strength * weight * 0.5;
    return oklchToHex({ l: current.l, c, h: tint.h });
  });
}

/**
 * The palette behind `color="monochrome"`: near-black in the light scheme and
 * near-white in the dark one, so a filled control is always the strongest
 * neutral on the page. Use it as the brand to make a whole app monochrome:
 *
 * ```ts
 * const theme = {
 *   light: { colors: { primary: monochromePalette('light') } },
 *   dark: { colors: { primary: monochromePalette('dark') } },
 * };
 * ```
 */
export function monochromePalette(scheme: 'light' | 'dark'): string[] {
  return scheme === 'dark'
    ? ['#18181B', '#27272A', '#3F3F46', '#71717A', '#D4D4D8', '#FAFAFA', '#FCFCFC', '#FDFDFD', '#FEFEFE', '#FFFFFF']
    : ['#F4F4F5', '#E4E4E7', '#D4D4D8', '#A1A1AA', '#52525B', '#18181B', '#111113', '#0B0B0C', '#050506', '#000000'];
}
