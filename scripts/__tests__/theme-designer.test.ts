import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { PlocksTheme } from '../../packages/ui/src/core/theme/types';
import { contrastRatio, relativeLuminance } from '../../packages/ui/src/core/theme/colorUtils';
import * as palettes from '../../packages/ui/src/core/theme/colorGeneration';
import {
  brandPalette, colorQuery, colorSettingsFromQuery, colorTheme, designTheme, exportTheme, INITIAL_SETTINGS,
  normalizeColorSettings, THEME_FILE_NAME, themePrompt, type ThemeSettings,
} from '../../apps/docs/components/theme-designer/model';

const tokens = { xs: '4px', sm: '8px', md: '16px', lg: '24px', xl: '32px', '2xl': '48px', '3xl': '64px' };
// Only the groups read by the pure exporter are needed for this fixture.
const base = (dark: boolean) => ({
  colors: {
    primary: Array(10).fill('#2563eb'),
    gray: dark
      ? ['#0E0E11', '#1C1C1E', '#2C2C2E', '#3A3A3C', '#48484A', '#636366', '#8E8E93', '#AEAEB2', '#C7C7CC', '#F2F2F7']
      : ['#F2F2F7', '#E5E5EA', '#D1D1D6', '#C7C7CC', '#AEAEB2', '#8E8E93', '#6D6D70', '#48484A', '#3A3A3C', '#1C1C1E'],
  },
  text: { primary: dark ? '#fff' : '#000', secondary: '#666', muted: '#777', disabled: '#aaa', link: '#2563eb' },
  backgrounds: { surface: dark ? '#1d1d1d' : '#ffffff' },
  spacing: tokens, fontSizes: tokens, radii: tokens,
  controlSizes: { md: { height: 40, fontSize: 16, paddingX: 12, radius: 8, iconSize: 20 } },
} as unknown as PlocksTheme);
const bases = { light: base(false), dark: base(true) };

test('both schemes have readable colors and a lossless typed export', () => {
  for (const brand of ['#fff', '#000', '#777777', '#7c3aed', '#00e5ff']) {
    const theme = designTheme({ ...INITIAL_SETTINGS, brand }, bases);
    for (const scheme of ['light', 'dark'] as const) {
      const side = theme[scheme]!;
      assert.equal(side.colors!.primary.length, 10);
      assert(contrastRatio(side.text!.onPrimary!, side.colors!.primary[5]) >= 4.5);
      assert(contrastRatio(side.text!.link, bases[scheme].backgrounds.surface) >= 4.5);
    }
    const source = exportTheme(theme);
    const payload = source.slice(source.indexOf(' = ') + 3, source.indexOf(' satisfies PlocksThemePair'));
    assert.deepEqual(JSON.parse(payload), theme);
  }
});
test('scales tokens and rejects invalid input', () => {
  const theme = designTheme({ ...INITIAL_SETTINGS, radius: 0, fontScale: 1.25, density: 0.75 }, bases);
  assert.equal(theme.light!.radii!.md, '0px');
  assert.equal(theme.light!.fontSizes!.md, '20px');
  assert.equal(theme.light!.spacing!.md, '12px');
  assert.throws(() => brandPalette('not a color'));
  assert.throws(() => designTheme({ ...INITIAL_SETTINGS, radius: NaN }, bases));
});
test('the apply-theme prompt embeds the export unchanged', () => {
  const source = exportTheme(designTheme({ ...INITIAL_SETTINGS, brand: '#7c3aed' }, bases));
  const prompt = themePrompt(source);
  assert(prompt.includes(source.trim()), 'prompt must carry the exported module verbatim');
  assert(prompt.includes(THEME_FILE_NAME));
  // The provider line the prompt gives is the one the export documents itself.
  assert(source.includes('<PlocksProvider theme={appTheme} colorSchemeMode="auto">'));
  assert(prompt.includes('<PlocksProvider theme={appTheme} colorSchemeMode="auto">'));
});

// Runs an exported module the way an app would: against the library's palette
// functions, with `getBuiltInTheme` answering from the fixture bases.
function evaluate(source: string) {
  const [, names] = /^import \{ (.+) \} from '@plocks\/ui';/.exec(source) ?? [];
  const used = (names ?? '').split(', ').filter(name => name && !name.startsWith('type '));
  const library: Record<string, unknown> = { ...palettes, getBuiltInTheme: (scheme: 'light' | 'dark') => bases[scheme] };
  for (const name of used) assert(name in library, `${name} is not a function the export may call`);
  const body = source.slice(source.indexOf('\n')).replace('export const appTheme =', 'return').replace(' satisfies PlocksThemePair;', ';');
  return new Function(...used, body)(...used.map(name => library[name]));
}
const hue = (hex: string) => palettes.hexToOklch(hex)!.h;

test('primary ramps come from generateColors, with the brand at the base shade', () => {
  const theme = designTheme({ ...INITIAL_SETTINGS, brand: '#7c3aed' }, bases);
  assert.deepEqual(theme.light!.colors!.primary, palettes.generateColors('#7c3aed'));
  assert.deepEqual(theme.dark!.colors!.primary, palettes.generateColors('#7c3aed', { scheme: 'dark' }));
  // Light runs lightest to darkest and dark the other way, the brand at 5 in both.
  const luminance = (ramp: string[]) => ramp.map(relativeLuminance);
  const [light, dark] = [luminance(theme.light!.colors!.primary!), luminance(theme.dark!.colors!.primary!)];
  for (let i = 1; i < 10; i++) { assert(light[i] < light[i - 1]); assert(dark[i] > dark[i - 1]); }
  // Only the generated ramps are overridden; a partial `colors` keeps the rest of the base theme.
  assert.deepEqual(Object.keys(theme.light!.colors!), ['primary']);

  const shifted = designTheme({ ...INITIAL_SETTINGS, brand: '#7c3aed', hueShift: 20, baseShade: 6 }, bases);
  assert.equal(shifted.light!.colors!.primary![6], '#7C3AED');
  assert.equal(shifted.dark!.colors!.primary![6], '#7C3AED');
  assert(hue(shifted.light!.colors!.primary![9]) - hue('#7c3aed') > 10, 'hue shift rotates the far end');
  assert.deepEqual(brandPalette('#7c3aed', false, { hueShift: 20, baseShade: 6 }), shifted.light!.colors!.primary);
});
test('tint neutrals recolors the gray ramp without changing its lightness', () => {
  assert.equal(designTheme(INITIAL_SETTINGS, bases).light!.colors!.gray, undefined);
  const theme = designTheme({ ...INITIAL_SETTINGS, brand: '#dc2626', neutralTint: 0.2 }, bases);
  for (const scheme of ['light', 'dark'] as const) {
    const gray = theme[scheme]!.colors!.gray!;
    const original = bases[scheme].colors.gray;
    assert.deepEqual(gray, palettes.tintColors(original, '#dc2626', 0.2));
    assert.notDeepEqual(gray, original);
    assert(Math.abs(hue(gray[5]) - hue('#dc2626')) < 6);
    gray.forEach((shade, index) => assert(Math.abs(palettes.hexToOklch(shade)!.l - palettes.hexToOklch(original[index])!.l) < 0.02));
    assert(contrastRatio(bases[scheme].text.primary, gray[scheme === 'dark' ? 1 : 0]) >= 4.5);
  }
});
test('monochrome primary uses the library palette and stays readable', () => {
  const theme = designTheme({ ...INITIAL_SETTINGS, brand: '#16a34a', monochrome: true, hueShift: 20, neutralTint: 0.1 }, bases);
  for (const scheme of ['light', 'dark'] as const) {
    const side = theme[scheme]!;
    assert.deepEqual(side.colors!.primary, palettes.monochromePalette(scheme));
    assert(contrastRatio(side.text!.onPrimary!, side.colors!.primary![5]) >= 4.5);
    assert(contrastRatio(side.text!.link, bases[scheme].backgrounds.surface) >= 4.5);
    // The picked color still tints the neutrals.
    assert.deepEqual(side.colors!.gray, palettes.tintColors(bases[scheme].colors.gray, '#16a34a', 0.1));
  }
});
test('contrast holds across hue shift, base shade and tint', () => {
  for (const brand of ['#fff', '#000', '#fde047', '#7c3aed']) for (const baseShade of [3, 5, 7]) for (const hueShift of [-30, 30]) {
    const theme = designTheme({ ...INITIAL_SETTINGS, brand, baseShade, hueShift, neutralTint: 0.3 }, bases);
    for (const scheme of ['light', 'dark'] as const) {
      const side = theme[scheme]!;
      assert(contrastRatio(side.text!.onPrimary!, side.colors!.primary![5]) >= 4.5, `${brand} ${scheme} button label`);
      assert(contrastRatio(side.text!.link, bases[scheme].backgrounds.surface) >= 4.5, `${brand} ${scheme} link`);
      // The selected-row fill follows the ramp only where body text still reads on it.
      const selected = side.backgrounds!.selected;
      if (selected) assert(contrastRatio(bases[scheme].text.primary, selected) >= 4.5, `${brand} ${scheme} selected row`);
    }
  }
  assert.equal(designTheme({ ...INITIAL_SETTINGS, brand: '#7c3aed' }, bases).light!.backgrounds!.selected, palettes.generateColors('#7c3aed')[1]);
});
test('settings from before the palette controls still load', () => {
  const legacy = { brand: '#7c3aed', radius: 8, fontScale: 1, density: 1 } as ThemeSettings;
  assert.deepEqual(designTheme(legacy, bases), designTheme({ ...INITIAL_SETTINGS, brand: '#7c3aed' }, bases));
  assert.deepEqual(normalizeColorSettings({ brand: 'nope', hueShift: 400, baseShade: -2, neutralTint: 9 }),
    { brand: INITIAL_SETTINGS.brand, hueShift: 30, baseShade: 3, neutralTint: 0.3, monochrome: false });
});
test('the export calls the library where it generated the ramp, and evaluates to the theme', () => {
  const cases: Partial<ThemeSettings>[] = [
    {}, { brand: '#7c3aed', hueShift: 12, baseShade: 6 }, { brand: '#dc2626', neutralTint: 0.15 },
    { monochrome: true }, { monochrome: true, neutralTint: 0.3, radius: 2 },
  ];
  for (const overrides of cases) {
    const settings = { ...INITIAL_SETTINGS, ...overrides };
    const theme = designTheme(settings, bases);
    const source = exportTheme(theme, { settings, bases });
    assert.deepEqual(evaluate(source), theme);
    assert(source.includes(' satisfies PlocksThemePair;'));
    assert.equal(source.includes('generateColorPair('), !settings.monochrome);
    assert.equal(source.includes('monochromePalette('), settings.monochrome);
    assert.equal(source.includes('tintColors('), settings.neutralTint > 0);
    assert.equal(/"primary": \[/.test(source), false, 'no literal primary ramp');
    assert(themePrompt(source).includes(source.trim()));
  }
  const source = exportTheme(designTheme({ ...INITIAL_SETTINGS, brand: '#7c3aed', hueShift: 12, baseShade: 6 }, bases),
    { settings: { ...INITIAL_SETTINGS, brand: '#7c3aed', hueShift: 12, baseShade: 6 }, bases });
  assert(source.includes(`const brand = '#7C3AED';\nconst primary = generateColorPair(brand, { hueShift: 12, baseShade: 6 });`));
  // Settings that did not produce the theme never put a wrong call in the module.
  const theme = designTheme({ ...INITIAL_SETTINGS, brand: '#7c3aed' }, bases);
  const mismatched = exportTheme(theme, { settings: { ...INITIAL_SETTINGS, brand: '#16a34a' }, bases });
  assert.equal(mismatched.includes('generateColorPair'), false);
  assert.deepEqual(evaluate(mismatched), theme);
});
test('the color settings round-trip through the designer URL, and nothing else does', () => {
  assert.equal(colorQuery(INITIAL_SETTINGS), '');
  const settings: ThemeSettings = { ...INITIAL_SETTINGS, brand: '#7c3aed', hueShift: -8, baseShade: 6, neutralTint: 0.12, monochrome: true, radius: 20 };
  const query = colorQuery(settings);
  assert.equal(query, '?primary=7C3AED&hue=-8&shade=6&tint=0.12&mono=1');
  const read = colorSettingsFromQuery(Object.fromEntries(new URLSearchParams(query)));
  assert.deepEqual(read, { brand: '#7c3aed', hueShift: -8, baseShade: 6, neutralTint: 0.12, monochrome: true });
  assert.equal(colorSettingsFromQuery({}), null);
  assert.equal(colorSettingsFromQuery({ utm_source: 'x' }), null);
  assert.deepEqual(colorSettingsFromQuery({ primary: 'zzz', tint: 'lots', hue: ['1', '2'] }), normalizeColorSettings());
});
test('the site palette theme carries colors only', () => {
  const theme = colorTheme({ brand: '#16a34a', neutralTint: 0.1 }, bases);
  for (const scheme of ['light', 'dark'] as const) {
    assert.deepEqual(Object.keys(theme[scheme]!).sort(), ['backgrounds', 'colorScheme', 'colors', 'states', 'text']);
    assert.deepEqual(theme[scheme]!.colors, designTheme({ ...INITIAL_SETTINGS, brand: '#16a34a', neutralTint: 0.1 }, bases)[scheme]!.colors);
  }
});
