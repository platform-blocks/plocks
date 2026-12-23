import React from 'react';
import { StyleSheet } from 'react-native';
import { render, screen } from '@testing-library/react-native';

import { DEFAULT_THEME } from '../../../core/theme/defaultTheme';
import { ThemeScope } from '../../../core/theme/ThemeProvider';
import { Progress } from '../Progress';

const trackColor = (testID: string) => StyleSheet.flatten(screen.getByTestId(testID).props.style).backgroundColor;

describe('Progress track color', () => {
  it('keeps the border tone when the theme sets no backgrounds.track', () => {
    render(<ThemeScope><Progress value={40} aria-label="Upload" testID="bar" /></ThemeScope>);
    expect(trackColor('bar')).toBe(DEFAULT_THEME.backgrounds.border);
  });

  it('follows theme.backgrounds.track, for the bar and the compound root', () => {
    render(
      <ThemeScope theme={{ backgrounds: { track: '#123456' } }}>
        <Progress value={40} aria-label="Upload" testID="bar" />
        <Progress.Root testID="root">
          <Progress.Section value={30} aria-label="Photos" />
        </Progress.Root>
      </ThemeScope>
    );
    expect(trackColor('bar')).toBe('#123456');
    expect(trackColor('root')).toBe('#123456');
  });

  it('lets trackColor win over the theme token', () => {
    render(
      <ThemeScope theme={{ backgrounds: { track: '#123456' } }}>
        <Progress value={40} aria-label="Upload" trackColor="#abcdef" testID="bar" />
      </ThemeScope>
    );
    expect(trackColor('bar')).toBe('#abcdef');
  });
});
