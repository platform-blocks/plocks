import React from 'react';
import { StyleSheet } from 'react-native';
import { render, screen } from '@testing-library/react-native';

import { ThemeScope } from '../../../core/theme/ThemeProvider';
import { Progress } from '../Progress';
import type { ProgressProps } from '../types';

const flat = (node: any) => (StyleSheet.flatten(node?.props?.style) || {}) as Record<string, unknown>;
const findHost = (node: any, testID: string): any => {
  if (!node || typeof node !== 'object') return null;
  if (Array.isArray(node)) return node.map((child) => findHost(child, testID)).find(Boolean) ?? null;
  if (node.props?.testID === testID) return node;
  return findHost(node.children ?? [], testID);
};
/** The fill is the track's only child. */
const bar = (testID = 'bar') => findHost(screen.toJSON(), testID).children[0];

describe('Progress styles API', () => {
  it('applies instance styles to each part, `style` winning over styles.track', () => {
    const { toJSON } = render(
      <Progress
        testID="bar"
        value={40}
        label="Upload"
        description="3 of 8 files"
        style={{ borderWidth: 9 }}
        styles={{
          root: { marginTop: 1 },
          track: { borderWidth: 3, borderStyle: 'dashed' },
          bar: { borderStyle: 'dotted' },
          label: { letterSpacing: 4 },
          description: { letterSpacing: 5 },
        }}
      />
    );
    expect(flat(toJSON()).marginTop).toBe(1);
    const track = flat(screen.getByTestId('bar'));
    expect(track.borderWidth).toBe(9);
    expect(track.borderStyle).toBe('dashed');
    expect(flat(bar()).borderStyle).toBe('dotted');
    expect(flat(screen.getByText('Upload')).letterSpacing).toBe(4);
    expect(flat(screen.getByText('3 of 8 files')).letterSpacing).toBe(5);
  });

  it('styles the error message', () => {
    render(<Progress value={40} label="Upload" error="Stalled" styles={{ error: { letterSpacing: 6 } }} />);
    expect(flat(screen.getByText('Stalled')).letterSpacing).toBe(6);
  });

  it('reads theme.components.Progress.styles under the instance styles', () => {
    render(
      <ThemeScope theme={{ components: { Progress: { styles: { track: { borderStyle: 'dotted', borderWidth: 4 }, bar: { borderWidth: 1 } } } } }}>
        <Progress testID="bar" value={40} aria-label="Upload" styles={{ track: { borderWidth: 6 } }} />
      </ThemeScope>
    );
    const track = flat(screen.getByTestId('bar'));
    expect(track.borderStyle).toBe('dotted');
    expect(track.borderWidth).toBe(6);
    expect(flat(bar()).borderWidth).toBe(1);
  });

  it('calls the function form with the theme and the props', () => {
    const styles = (_theme: unknown, props: ProgressProps) => ({ bar: { borderWidth: props.value >= 100 ? 3 : 0 } });
    render(<Progress testID="bar" value={100} aria-label="Upload" styles={styles} />);
    expect(flat(bar()).borderWidth).toBe(3);
  });
});
