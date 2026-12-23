import { literalText, normalizeHex, onColor, pickReadable, resolveAccentColor } from '@plocks/ui';
import type { ColorProp, PlocksTheme } from '@plocks/ui';

export interface EventColors {
  /** Fill of the event. */
  backgroundColor: string;
  /** Text color readable on the fill. */
  textColor: string;
}

const cache = new WeakMap<PlocksTheme, Map<string, EventColors>>();

/**
 * Resolve an event `color` — a theme palette name (`'success'`), shade syntax
 * (`'primary.7'`) or any CSS color — to its fill and a text color that stays
 * readable on it. Without a color the event takes the primary palette.
 */
export function resolveEventColors(theme: PlocksTheme, color?: ColorProp): EventColors {
  const key = color ?? '';
  let themeCache = cache.get(theme);
  if (!themeCache) {
    themeCache = new Map();
    cache.set(theme, themeCache);
  }
  const cached = themeCache.get(key);
  if (cached) return cached;

  const backgroundColor = resolveAccentColor(theme, color) ?? resolveAccentColor(theme, 'primary') ?? '#228BE6';
  const hex = normalizeHex(backgroundColor);
  let textColor: string;
  if (hex) {
    // Contrast is measured against literal colors: `var(--x)` has no luminance.
    const text = literalText(theme);
    const candidates = [text.onPrimary, '#FFFFFF', text.primary, '#111827'].filter(
      (candidate): candidate is string => typeof candidate === 'string' && normalizeHex(candidate) !== null
    );
    textColor = pickReadable(candidates, hex);
  } else {
    textColor = onColor(theme, backgroundColor);
  }
  const result = { backgroundColor, textColor };
  themeCache.set(key, result);
  return result;
}
