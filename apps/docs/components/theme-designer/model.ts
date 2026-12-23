import type { PlocksTheme, PlocksThemePair, PlocksThemeOverride } from '@plocks/ui';
import { contrastRatio, normalizeHex, readableTextOn, withAlpha } from '../../../../packages/ui/src/core/theme/colorUtils';
import { generateColors, monochromePalette, tintColors } from '../../../../packages/ui/src/core/theme/colorGeneration';

type Scheme = 'light' | 'dark';
export type ThemeBases = { light: PlocksTheme; dark: PlocksTheme };

/** The color half of the designer: everything the palette is generated from. */
export interface ColorSettings {
  /** The picked color. Sits at `baseShade` of the primary ramp and tints the neutrals. */
  brand: string;
  /** Degrees the hue drifts across the primary ramp (`generateColors`' `hueShift`). */
  hueShift: number;
  /** Index of the primary ramp the picked color occupies (`generateColors`' `baseShade`). */
  baseShade: number;
  /** How far the gray ramp is tinted toward the picked color (`tintColors`' amount); 0 leaves it alone. */
  neutralTint: number;
  /** Use `monochromePalette` as the primary ramp instead of generating one. */
  monochrome: boolean;
}
export interface ThemeSettings extends ColorSettings { radius: number; fontScale: number; density: number }

export const HUE_SHIFT_LIMIT = 30;
export const BASE_SHADE_RANGE = [3, 7] as const;
export const NEUTRAL_TINT_MAX = 0.3;

export const INITIAL_SETTINGS: ThemeSettings = {
  brand: '#2563eb', hueShift: 0, baseShade: 5, neutralTint: 0, monochrome: false, radius: 8, fontScale: 1, density: 1,
};

const clamp = (value: unknown, min: number, max: number, fallback: number) => {
  const number = typeof value === 'number' ? value : NaN;
  return Number.isFinite(number) ? Math.min(max, Math.max(min, number)) : fallback;
};

/**
 * Completes and clamps color settings. Settings saved or linked before a field
 * existed (a bare `{ brand }`, say) load with that field's default, which is
 * the value that leaves the palette as `generateColors(brand)` alone makes it.
 */
export function normalizeColorSettings(input: Partial<ColorSettings> = {}): ColorSettings {
  return {
    brand: (typeof input.brand === 'string' && normalizeHex(input.brand)) || INITIAL_SETTINGS.brand,
    hueShift: Math.round(clamp(input.hueShift, -HUE_SHIFT_LIMIT, HUE_SHIFT_LIMIT, 0)),
    baseShade: Math.round(clamp(input.baseShade, BASE_SHADE_RANGE[0], BASE_SHADE_RANGE[1], 5)),
    neutralTint: Math.round(clamp(input.neutralTint, 0, NEUTRAL_TINT_MAX, 0) * 100) / 100,
    monochrome: input.monochrome === true,
  };
}

/** The primary ramp for one scheme: 10 shades, the picked color at `baseShade`. */
export function brandPalette(input: string, dark = false, options: Partial<Omit<ColorSettings, 'brand'>> = {}): string[] {
  const brand = normalizeHex(input);
  if (!brand) throw new Error('Enter a three- or six-digit hex color.');
  const { hueShift, baseShade, monochrome } = normalizeColorSettings({ ...options, brand });
  const scheme: Scheme = dark ? 'dark' : 'light';
  return monochrome ? monochromePalette(scheme) : generateColors(brand, { scheme, hueShift, baseShade });
}

/** The gray ramp tinted toward the picked color, or `undefined` when the tint is off. */
export function neutralPalette(settings: Partial<ColorSettings>, gray: readonly string[] | undefined): string[] | undefined {
  const { brand, neutralTint } = normalizeColorSettings(settings);
  return gray && neutralTint > 0 ? tintColors(gray, brand, neutralTint) : undefined;
}

function colorSide(input: Partial<ColorSettings>, base: PlocksTheme, scheme: Scheme): PlocksThemeOverride {
  const settings = normalizeColorSettings(input);
  const dark = scheme === 'dark';
  const primary = brandPalette(settings.brand, dark, settings);
  const gray = neutralPalette(settings, base.colors.gray);
  const link = [...primary.slice(5), '#000000', '#ffffff'].find(color => contrastRatio(color, base.backgrounds.surface) >= 4.5)!;
  const selected = (dark ? [2, 1, 0] : [1, 0]).map(index => primary[index]).find(color => contrastRatio(base.text.primary, color) >= 4.5);
  return {
    colorScheme: scheme,
    // Only the generated ramps: every other palette stays the base theme's.
    colors: gray ? { primary, gray } : { primary },
    text: { ...base.text, link, onPrimary: readableTextOn(primary[5]) },
    // The two tokens the built-in themes derive from their own primary ramp.
    // `selected` sits under body text, so it takes the strongest tint that
    // still reads (a very light brand low in the ramp leaves none in dark).
    backgrounds: selected ? { selected } : {},
    states: { ...base.states, focusRing: withAlpha(primary[5], dark ? 0.55 : 0.45) },
  };
}

/** The color groups alone, as a theme pair: what the home page's palette control feeds the site's provider. */
export function colorTheme(settings: Partial<ColorSettings>, bases: ThemeBases): PlocksThemePair {
  return { light: colorSide(settings, bases.light, 'light'), dark: colorSide(settings, bases.dark, 'dark') };
}

const scale = (values: Record<string, string>, factor: number) =>
  Object.fromEntries(Object.entries(values).map(([key, value]) => [key, `${Math.round(parseFloat(value) * factor * 100) / 100}px`]));

export function designTheme(settings: ThemeSettings, bases: ThemeBases): PlocksThemePair {
  const { radius, fontScale, density } = settings;
  if (![radius, fontScale, density].every(Number.isFinite) || radius < 0 || fontScale <= 0 || density <= 0) throw new Error('Invalid theme settings');
  if (!normalizeHex(settings.brand)) throw new Error('Enter a three- or six-digit hex color.');
  const side = (scheme: Scheme): PlocksThemeOverride => {
    const base = bases[scheme];
    return {
      ...colorSide(settings, base, scheme),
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

const PROVIDER_COMMENT = '// <PlocksProvider theme={appTheme} colorSchemeMode="auto">…</PlocksProvider>';
const same = (a: readonly string[] | undefined, b: readonly string[] | undefined) =>
  !!a && !!b && a.length === b.length && a.every((shade, index) => shade === b[index]);

/**
 * The theme as a TypeScript module.
 *
 * With `source` — the settings and base themes `designTheme` was called with,
 * the bases being the library's built-in themes — the generated ramps are
 * written as the library calls that produce them (`generateColorPair`,
 * `monochromePalette`, `tintColors`) instead of ten literal shades each, so the
 * module says where its colors come from and stays editable. A ramp the calls
 * would not reproduce exactly is written out literally, as is everything when
 * `source` is omitted.
 */
export function exportTheme(theme: PlocksThemePair, source?: { settings: ThemeSettings; bases: ThemeBases }): string {
  const imports = new Set<string>();
  const declarations: string[] = [];
  let data: PlocksThemePair = theme;

  const { light, dark } = theme;
  if (source && light?.colors && dark?.colors) {
    const settings = normalizeColorSettings(source.settings);
    const colors = { light: { ...light.colors } as Record<string, unknown>, dark: { ...dark.colors } as Record<string, unknown> };
    const brand = settings.brand.toUpperCase();
    let usesBrand = false;

    if (same(light.colors.primary, brandPalette(brand, false, settings)) && same(dark.colors.primary, brandPalette(brand, true, settings))) {
      if (settings.monochrome) {
        imports.add('monochromePalette');
        declarations.push(`const primary = { light: monochromePalette('light'), dark: monochromePalette('dark') };`);
      } else {
        const options = [
          settings.hueShift !== 0 && `hueShift: ${settings.hueShift}`,
          settings.baseShade !== 5 && `baseShade: ${settings.baseShade}`,
        ].filter(Boolean).join(', ');
        imports.add('generateColorPair');
        usesBrand = true;
        declarations.push(`const primary = generateColorPair(brand${options ? `, { ${options} }` : ''});`);
      }
      colors.light.primary = '@@primary.light@@';
      colors.dark.primary = '@@primary.dark@@';
    }

    if (
      light.colors.gray && dark.colors.gray &&
      same(light.colors.gray, neutralPalette(settings, source.bases.light.colors.gray)) &&
      same(dark.colors.gray, neutralPalette(settings, source.bases.dark.colors.gray))
    ) {
      imports.add('getBuiltInTheme').add('tintColors');
      usesBrand = true;
      const tinted = (scheme: Scheme) => `tintColors(getBuiltInTheme('${scheme}').colors.gray, brand, ${settings.neutralTint})`;
      declarations.push(`const gray = {\n  light: ${tinted('light')},\n  dark: ${tinted('dark')},\n};`);
      colors.light.gray = '@@gray.light@@';
      colors.dark.gray = '@@gray.dark@@';
    }

    if (usesBrand) declarations.unshift(`const brand = '${brand}';`);
    data = { light: { ...light, colors: colors.light }, dark: { ...dark, colors: colors.dark } } as PlocksThemePair;
  }

  const names = [...imports].sort().concat('type PlocksThemePair');
  const importLine = imports.size ? `import { ${names.join(', ')} } from '@plocks/ui';` : `import type { PlocksThemePair } from '@plocks/ui';`;
  const body = JSON.stringify(data, null, 2).replace(/"@@([a-z.]+)@@"/g, '$1');
  return `${importLine}\n\n${declarations.length ? `${declarations.join('\n')}\n\n` : ''}export const appTheme = ${body} satisfies PlocksThemePair;\n\n${PROVIDER_COMMENT}\n`;
}

/**
 * The color settings as a query string for the designer's own URL
 * (`/theming?primary=7C3AED&tint=0.1`): how another page hands its palette
 * over. Colors only, and only the ones that differ from the defaults.
 */
export function colorQuery(input: Partial<ColorSettings>): string {
  const settings = normalizeColorSettings(input);
  const initial = normalizeColorSettings();
  const params = [
    settings.brand !== initial.brand && `primary=${settings.brand.slice(1).toUpperCase()}`,
    settings.hueShift !== 0 && `hue=${settings.hueShift}`,
    settings.baseShade !== 5 && `shade=${settings.baseShade}`,
    settings.neutralTint !== 0 && `tint=${settings.neutralTint}`,
    settings.monochrome && 'mono=1',
  ].filter(Boolean);
  return params.length ? `?${params.join('&')}` : '';
}

/** Reads `colorQuery`'s parameters back. `null` when the query names none of them; bad values fall back to defaults. */
export function colorSettingsFromQuery(params: Record<string, unknown>): ColorSettings | null {
  const text = (key: string) => { const value = params[key]; return typeof value === 'string' && value.length <= 16 ? value : undefined; };
  const number = (key: string) => { const value = text(key); return value === undefined || value === '' ? undefined : Number(value); };
  if (!['primary', 'hue', 'shade', 'tint', 'mono'].some(key => text(key) !== undefined)) return null;
  const primary = text('primary');
  return normalizeColorSettings({
    brand: primary ? `#${primary.replace(/^#/, '')}` : undefined,
    hueShift: number('hue'), baseShade: number('shade'), neutralTint: number('tint'), monochrome: text('mono') === '1',
  });
}

/** File name of the designer's TypeScript download, and the one the prompt asks for. */
export const THEME_FILE_NAME = 'plocks-theme.ts';

/**
 * "Apply this theme" as a prompt for an AI coding agent: the instructions the
 * export already carries in its closing comment, spelled out as steps, then the
 * exported module itself — `code` is `exportTheme()`'s output, embedded whole.
 */
export function themePrompt(code: string, siteUrl = 'https://plocks.dev'): string {
  const fence = '```';
  return [
    'Apply this plocks theme to this app.',
    '',
    `1. Save the module below as \`${THEME_FILE_NAME}\`, beside the file that renders \`PlocksProvider\`.`,
    '2. Import `appTheme` from it and pass it to the provider: `<PlocksProvider theme={appTheme} colorSchemeMode="auto">`. The export holds a light and a dark theme, and `colorSchemeMode="auto"` keeps switching between them with the system setting.',
    `3. Leave the values as they are — they were generated by the theme designer at ${siteUrl}/theming, which checks their text contrast.`,
    '',
    `${fence}ts`,
    code.trim(),
    fence,
    '',
    `Theming guide as Markdown: ${siteUrl}/llms/guides/theming.md`,
  ].join('\n');
}
