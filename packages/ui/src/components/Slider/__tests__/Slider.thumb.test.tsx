import React from 'react';
import { StyleSheet, View } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { DEFAULT_THEME } from '../../../core/theme/defaultTheme';
import { ThemeScope } from '../../../core/theme/ThemeProvider';
import { RangeSlider, Slider } from '../Slider';

// The halo is hidden from assistive tech, so queries have to opt in to see it.
const HIDDEN = { includeHiddenElements: true };
const styleOf = (testID: string) => StyleSheet.flatten(screen.getByTestId(testID, HIDDEN).props.style);

/** Background colors of every host View in the tree. */
const backgroundColors = () =>
  screen.UNSAFE_getAllByType(View).map((view) => StyleSheet.flatten(view.props.style)?.backgroundColor);

describe('Slider thumbVariant', () => {
  it('keeps the contrasting ring by default', () => {
    render(<ThemeScope><Slider label="Volume" defaultValue={40} testID="s" /></ThemeScope>);
    const style = styleOf('s-thumb');
    expect(style.borderWidth).toBe(2);
    expect(style.borderColor).toBe(DEFAULT_THEME.backgrounds.surface);
  });

  it('"filled" paints the thumb in the active color with no border', () => {
    render(<ThemeScope><Slider label="Volume" defaultValue={40} color="#ff0000" thumbVariant="filled" testID="s" /></ThemeScope>);
    const style = styleOf('s-thumb');
    expect(style.backgroundColor).toBe('#ff0000');
    expect(style.borderWidth).toBe(0);
  });

  it('"white" paints a white thumb with a hairline border', () => {
    render(<ThemeScope><Slider label="Volume" defaultValue={40} color="#ff0000" thumbVariant="white" testID="s" /></ThemeScope>);
    const style = styleOf('s-thumb');
    expect(style.backgroundColor).toBe('#FFFFFF');
    expect(style.borderWidth).toBe(1);
    expect(style.borderColor).toBe(DEFAULT_THEME.backgrounds.border);
  });

  it('applies to both RangeSlider thumbs', () => {
    render(<ThemeScope><RangeSlider label="Price" defaultValue={[20, 60]} thumbVariant="white" testID="r" /></ThemeScope>);
    expect(styleOf('r-thumb-min').backgroundColor).toBe('#FFFFFF');
    expect(styleOf('r-thumb-max').backgroundColor).toBe('#FFFFFF');
  });
});

describe('Slider withThumbHalo', () => {
  it('draws no halo unless asked', () => {
    render(<ThemeScope><Slider label="Volume" defaultValue={40} testID="s" /></ThemeScope>);
    fireEvent(screen.getByTestId('s-thumb'), 'focus');
    expect(screen.queryByTestId('s-thumb-halo', HIDDEN)).toBeNull();
  });

  it('shows the halo only while the thumb is focused', () => {
    render(<ThemeScope><Slider label="Volume" defaultValue={40} color="#ff0000" withThumbHalo testID="s" /></ThemeScope>);
    expect(screen.queryByTestId('s-thumb-halo', HIDDEN)).toBeNull();

    fireEvent(screen.getByTestId('s-thumb'), 'focus');
    const halo = styleOf('s-thumb-halo');
    const thumb = styleOf('s-thumb');
    expect(halo.backgroundColor).toBe('#ff0000');
    expect(halo.width).toBe((thumb.width as number) * 2);
    expect(halo.pointerEvents).toBe('none');

    fireEvent(screen.getByTestId('s-thumb'), 'blur');
    expect(screen.queryByTestId('s-thumb-halo', HIDDEN)).toBeNull();
  });

  it('takes the accent color behind a white thumb', () => {
    render(
      <ThemeScope><Slider label="Volume" defaultValue={40} color="#ff0000" thumbVariant="white" withThumbHalo testID="s" /></ThemeScope>
    );
    fireEvent(screen.getByTestId('s-thumb'), 'focus');
    expect(styleOf('s-thumb-halo').backgroundColor).toBe('#ff0000');
  });

  it('haloes only the focused RangeSlider thumb', () => {
    render(<ThemeScope><RangeSlider label="Price" defaultValue={[20, 60]} withThumbHalo testID="r" /></ThemeScope>);
    fireEvent(screen.getByTestId('r-thumb-max'), 'focus');
    expect(screen.getByTestId('r-thumb-max-halo', HIDDEN)).toBeTruthy();
    expect(screen.queryByTestId('r-thumb-min-halo', HIDDEN)).toBeNull();
  });
});

describe('Slider track color', () => {
  it('defaults to the theme borderStrong when backgrounds.track is unset', () => {
    render(<ThemeScope><Slider label="Volume" defaultValue={40} /></ThemeScope>);
    expect(backgroundColors()).toContain(DEFAULT_THEME.backgrounds.borderStrong);
  });

  it('follows theme.backgrounds.track', () => {
    render(
      <ThemeScope theme={{ backgrounds: { track: '#123456' } }}>
        <Slider label="Volume" defaultValue={40} />
        <RangeSlider label="Price" defaultValue={[20, 60]} />
      </ThemeScope>
    );
    expect(backgroundColors().filter((color) => color === '#123456')).toHaveLength(2);
  });

  it('lets trackColor win over the theme token', () => {
    render(
      <ThemeScope theme={{ backgrounds: { track: '#123456' } }}>
        <Slider label="Volume" defaultValue={40} trackColor="#abcdef" />
      </ThemeScope>
    );
    const colors = backgroundColors();
    expect(colors).toContain('#abcdef');
    expect(colors).not.toContain('#123456');
  });
});
