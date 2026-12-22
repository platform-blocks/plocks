import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { PlocksTheme } from '../../packages/ui/src/core/theme/types';
import { contrastRatio } from '../../packages/ui/src/core/theme/colorUtils';
import { brandPalette, designTheme, exportTheme, INITIAL_SETTINGS } from '../../apps/docs/components/theme-designer/model';

const tokens = { xs: '4px', sm: '8px', md: '16px', lg: '24px', xl: '32px', '2xl': '48px', '3xl': '64px' };
// Only the groups read by the pure exporter are needed for this fixture.
const base = (dark: boolean) => ({
  colors: { primary: Array(10).fill('#2563eb') },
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
