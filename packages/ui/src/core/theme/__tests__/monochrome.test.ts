import { contrastRatio } from '../colorUtils';
import { getBuiltInTheme } from '../utils';
import { resolveVariantRoles } from '../variantRoles';

describe('color="monochrome"', () => {
  it.each(['light', 'dark'] as const)('resolves to the strongest neutral in %s', (scheme) => {
    const theme = getBuiltInTheme(scheme);
    const page = scheme === 'dark' ? '#000000' : '#FFFFFF';
    const filled = resolveVariantRoles(theme, { variant: 'filled', color: 'monochrome' });
    expect(filled.fill).toBe(theme.colors.monochrome![5]);
    expect(contrastRatio(filled.fill, page)).toBeGreaterThan(12);
    expect(contrastRatio(filled.text, filled.fill)).toBeGreaterThanOrEqual(4.5);

    for (const variant of ['outline', 'light', 'subtle'] as const) {
      const roles = resolveVariantRoles(theme, { variant, color: 'monochrome' });
      expect(contrastRatio(roles.text, theme.backgrounds.surface)).toBeGreaterThanOrEqual(4.5);
    }
  });
});
