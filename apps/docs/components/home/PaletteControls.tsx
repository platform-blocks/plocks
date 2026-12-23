import React from 'react';
import { Block, ColorInput, SegmentedControl, Slider, getBuiltInTheme, normalizeHex, useTheme, useThemeMode } from '@plocks/ui';
import { NEUTRAL_TINT_MAX } from '../theme-designer/model';
import { setSitePalette, useSitePalette } from '../../utils/sitePalette';

const SCHEMES = [{ value: 'light', label: 'Light' }, { value: 'dark', label: 'Dark' }];
// What the color field shows before anything is picked: the site's own primary.
const SITE_PRIMARY = getBuiltInTheme('light').primaryColor;

/**
 * The options behind the home page palette control's "Customize": any primary
 * color, how far the neutrals lean toward it, and the color scheme. Loaded on
 * demand by PaletteConfigurator and rendered on the client only, so it is free
 * to read the reader's scheme.
 */
export default function PaletteControls() {
  const palette = useSitePalette();
  const { colorScheme } = useTheme();
  const { setMode } = useThemeMode();
  const brand = palette?.brand ?? SITE_PRIMARY;
  const neutralTint = palette?.neutralTint ?? 0;

  return (
    <Block direction="row" align="flex-end" wrap="wrap" gap="lg">
      <Block grow basis={200} miw={180}>
        <ColorInput
          label="Custom color"
          value={brand}
          onChange={color => { const next = normalizeHex(color); if (next) setSitePalette({ brand: next, neutralTint }); }}
        />
      </Block>
      <Block grow basis={200} miw={180}>
        <Slider
          label={`Tint neutrals: ${Math.round(neutralTint * 100)}%`}
          min={0}
          max={NEUTRAL_TINT_MAX}
          step={0.01}
          value={neutralTint}
          onChange={value => setSitePalette({ brand, neutralTint: value })}
        />
      </Block>
      <SegmentedControl
        accessibilityLabel="Color scheme"
        data={SCHEMES}
        value={colorScheme}
        onChange={value => setMode(value === 'dark' ? 'dark' : 'light')}
      />
    </Block>
  );
}
