import type { PlocksTheme, PlocksThemePair, PlocksThemeOverride } from '@plocks/ui';
import { composite, contrastRatio, normalizeHex, readableTextOn } from '../../../../packages/ui/src/core/theme/colorUtils';

export interface ThemeSettings { brand: string; radius: number; fontScale: number; density: number }
export const INITIAL_SETTINGS: ThemeSettings = { brand: '#2563eb', radius: 8, fontScale: 1, density: 1 };

export function brandPalette(input: string, dark = false): string[] {
  const brand = normalizeHex(input);
  if (!brand) throw new Error('Enter a three- or six-digit hex color.');
  const surface = dark ? '#000000' : '#ffffff';
  const opposite = dark ? '#ffffff' : '#000000';
  return [0.06, 0.14, 0.28, 0.45, 0.7].map(alpha => composite(brand, surface, alpha))
    .concat(brand, ...[0.12, 0.25, 0.42, 0.58].map(alpha => composite(opposite, brand, alpha)));
}

const scale = (values: Record<string, string>, factor: number) =>
  Object.fromEntries(Object.entries(values).map(([key, value]) => [key, `${Math.round(parseFloat(value) * factor * 100) / 100}px`]));

export function designTheme(settings: ThemeSettings, bases: { light: PlocksTheme; dark: PlocksTheme }): PlocksThemePair {
  const { brand, radius, fontScale, density } = settings;
  if (![radius, fontScale, density].every(Number.isFinite) || radius < 0 || fontScale <= 0 || density <= 0) throw new Error('Invalid theme settings');
  const side = (scheme: 'light' | 'dark'): PlocksThemeOverride => {
    const base = bases[scheme];
    const palette = brandPalette(brand, scheme === 'dark');
    const link = [...palette.slice(5), '#000000', '#ffffff'].find(color => contrastRatio(color, base.backgrounds.surface) >= 4.5)!;
    return {
      colorScheme: scheme,
      colors: { ...base.colors, primary: palette },
      text: { ...base.text, link, onPrimary: readableTextOn(palette[5]) },
      spacing: scale(base.spacing, density) as PlocksTheme['spacing'],
      fontSizes: scale(base.fontSizes, fontScale) as PlocksTheme['fontSizes'],
      radii: Object.fromEntries(['xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl'].map((key, index) => [key, `${Math.round(radius * [0.25, 0.5, 1, 1.5, 2, 3, 4][index])}px`])) as PlocksTheme['radii'],
      controlSizes: Object.fromEntries(Object.entries(base.controlSizes).map(([key, control]) => [key, {
        ...control, height: Math.max(control.height * density, control.fontSize * fontScale + 16),
        fontSize: control.fontSize * fontScale, paddingX: control.paddingX * density, radius,
      }])),
    };
  };
  return { light: side('light'), dark: side('dark') };
}

export function exportTheme(theme: PlocksThemePair): string {
  return `import type { PlocksThemePair } from '@plocks/ui';\n\nexport const appTheme = ${JSON.stringify(theme, null, 2)} satisfies PlocksThemePair;\n\n// <PlocksProvider theme={appTheme} colorSchemeMode="auto">…</PlocksProvider>\n`;
}
