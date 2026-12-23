import {
  generateColorPair,
  generateColors,
  hexToOklch,
  mixColors,
  monochromePalette,
  oklchToHex,
  tintColors,
} from '../colorGeneration';
import { contrastRatio, relativeLuminance } from '../colorUtils';
import { DEFAULT_THEME } from '../defaultTheme';

describe('oklch conversion', () => {
  it('round-trips sRGB colors', () => {
    for (const hex of ['#2563EB', '#FFFFFF', '#000000', '#FDE68A', '#DC2626', '#10B981', '#7F7F7F']) {
      expect(oklchToHex(hexToOklch(hex)!)).toBe(hex);
    }
  });

  it('knows white, black and a hue', () => {
    expect(hexToOklch('#fff')!.l).toBeCloseTo(1, 3);
    expect(hexToOklch('#000')!.l).toBeCloseTo(0, 3);
    expect(hexToOklch('#FF0000')!.h).toBeCloseTo(29.2, 0);
    expect(hexToOklch('rgb(0,0,0)')).toBeNull();
  });

  it('reduces chroma, not hue or lightness, for out-of-gamut colors', () => {
    const hex = oklchToHex({ l: 0.7, c: 0.4, h: 150 });
    const back = hexToOklch(hex)!;
    expect(back.l).toBeCloseTo(0.7, 1);
    expect(Math.abs(back.h - 150)).toBeLessThan(3);
    expect(back.c).toBeLessThan(0.4);
  });
});

describe('generateColors', () => {
  it('returns ten shades with the input kept at the base index', () => {
    const light = generateColors('#375eac');
    expect(light).toHaveLength(10);
    expect(light[5]).toBe('#375EAC');
    expect(generateColors('#375EAC', { baseShade: 7 })[7]).toBe('#375EAC');
  });

  it('runs lightest to darkest in light, and the reverse in dark', () => {
    const { light, dark } = generateColorPair('#2563EB');
    const lum = (palette: string[]) => palette.map(relativeLuminance);
    const lightLum = lum(light);
    const darkLum = lum(dark);
    for (let i = 1; i < 10; i++) {
      expect(lightLum[i]).toBeLessThan(lightLum[i - 1]);
      expect(darkLum[i]).toBeGreaterThan(darkLum[i - 1]);
    }
  });

  it('gives equal lightness steps on each side of the base', () => {
    const lightness = generateColors('#16A34A').map((shade) => hexToOklch(shade)!.l);
    const steps = [1, 2, 3, 4].map((i) => lightness[i - 1] - lightness[i]);
    for (const step of steps) expect(step).toBeCloseTo(steps[0], 1);
  });

  it('keeps hue unless asked to shift it', () => {
    const base = hexToOklch('#375EAC')!.h;
    const flat = generateColors('#375EAC').map((shade) => hexToOklch(shade)!.h);
    expect(Math.abs(flat[8] - base)).toBeLessThan(3);
    const shifted = generateColors('#375EAC', { hueShift: 20 }).map((shade) => hexToOklch(shade)!.h);
    expect(shifted[9] - base).toBeGreaterThan(10);
  });

  it('stays monotonic for very light and very dark inputs', () => {
    for (const input of ['#FEF9C3', '#0B1020']) {
      const lum = generateColors(input).map(relativeLuminance);
      for (let i = 1; i < 10; i++) expect(lum[i]).toBeLessThanOrEqual(lum[i - 1]);
    }
  });

  it('produces text-capable far shades', () => {
    const light = generateColors('#F59E0B');
    expect(contrastRatio(light[9], '#FFFFFF')).toBeGreaterThan(4.5);
  });

  it('rejects non-hex input', () => {
    expect(() => generateColors('tomato')).toThrow(/hex/);
  });
});

describe('tintColors', () => {
  it('keeps lightness and moves hue toward the tint', () => {
    const gray = DEFAULT_THEME.colors.gray;
    const tinted = tintColors(gray, '#375EAC', 0.2);
    expect(tinted).toHaveLength(gray.length);
    const tintHue = hexToOklch('#375EAC')!.h;
    tinted.forEach((shade, index) => {
      expect(hexToOklch(shade)!.l).toBeCloseTo(hexToOklch(gray[index])!.l, 1);
    });
    expect(Math.abs(hexToOklch(tinted[5])!.h - tintHue)).toBeLessThan(6);
    expect(hexToOklch(tinted[5])!.c).toBeGreaterThan(hexToOklch(tinted[0])!.c);
  });

  it('is a no-op at amount 0 for neutral input and tolerates bad colors', () => {
    expect(tintColors(['#808080'], '#375EAC', 0)).toEqual(['#808080']);
    expect(tintColors(['#808080'], 'nope')).toEqual(['#808080']);
  });
});

describe('mixColors / monochromePalette', () => {
  it('mixes between two colors', () => {
    expect(mixColors('#000000', '#FFFFFF', 0)).toBe('#000000');
    expect(mixColors('#000000', '#FFFFFF', 1)).toBe('#FFFFFF');
    const mid = relativeLuminance(mixColors('#000000', '#FFFFFF', 0.5));
    expect(mid).toBeGreaterThan(0.1);
    expect(mid).toBeLessThan(0.4);
  });

  it('is strongest-neutral at the base in both schemes', () => {
    expect(contrastRatio(monochromePalette('light')[5], '#FFFFFF')).toBeGreaterThan(12);
    expect(contrastRatio(monochromePalette('dark')[5], '#000000')).toBeGreaterThan(12);
  });
});

describe('partial color overrides', () => {
  it('accepts one generated palette and keeps the others', () => {
    const { mergeTheme } = require('../utils');
    const { DEFAULT_THEME } = require('../defaultTheme');
    const ramp = generateColors('#375EAC');
    const override: import('../types').PlocksThemeOverride = { colors: { primary: ramp } };
    const merged = mergeTheme(DEFAULT_THEME, override);
    expect(merged.colors.primary).toEqual(ramp);
    expect(merged.colors.gray).toEqual(DEFAULT_THEME.colors.gray);
  });
});
