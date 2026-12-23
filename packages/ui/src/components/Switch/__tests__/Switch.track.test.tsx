import React from 'react';
import { StyleSheet } from 'react-native';
import { render, screen } from '@testing-library/react-native';

import { DEFAULT_THEME } from '../../../core/theme/defaultTheme';
import { ThemeScope } from '../../../core/theme/ThemeProvider';
import { Switch } from '../Switch';

/** The track is the switch's only child; its animated style carries the fill. */
const trackColor = (testID: string) => {
  const [track] = screen.getByTestId(testID).children;
  if (!track || typeof track === 'string') throw new Error('Switch track not found');
  return StyleSheet.flatten(track.props.style).backgroundColor;
};

describe('Switch track color', () => {
  it('rests on borderStrong when the theme sets no backgrounds.track', () => {
    render(<ThemeScope><Switch label="Wi-Fi" testID="sw" /></ThemeScope>);
    expect(trackColor('sw')).toBe(DEFAULT_THEME.backgrounds.borderStrong);
  });

  it('rests on theme.backgrounds.track when set', () => {
    render(
      <ThemeScope theme={{ backgrounds: { track: '#123456' } }}>
        <Switch label="Wi-Fi" testID="sw" />
      </ThemeScope>
    );
    expect(trackColor('sw')).toBe('#123456');
  });
});
