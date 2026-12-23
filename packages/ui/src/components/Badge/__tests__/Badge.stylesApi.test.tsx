import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { render, screen } from '@testing-library/react-native';

import { ThemeScope } from '../../../core/theme/ThemeProvider';
import { Badge } from '../Badge';
import type { BadgeProps } from '../types';

const flat = (node: any) => (StyleSheet.flatten(node.props.style) || {}) as Record<string, unknown>;
/** The wrapper View around a section's content. */
const sectionOf = (testID: string) => {
  let node: any = screen.getByTestId(testID).parent;
  while (node && typeof node.type !== 'string') node = node.parent;
  return node;
};

describe('Badge styles API', () => {
  it('applies instance styles to each part, `style` winning over styles.root', () => {
    render(
      <Badge
        testID="badge"
        startSection={<Text testID="start">s</Text>}
        endSection={<Text testID="end">e</Text>}
        style={{ borderWidth: 9 }}
        styles={{
          root: { borderWidth: 3, borderStyle: 'dashed' },
          label: { letterSpacing: 2 },
          startSection: { marginEnd: 21 },
          endSection: { marginStart: 22 },
        }}
      >
        New
      </Badge>
    );
    const root = flat(screen.getByTestId('badge'));
    expect(root.borderWidth).toBe(9);
    expect(root.borderStyle).toBe('dashed');
    expect(flat(screen.getByText('New')).letterSpacing).toBe(2);
    expect(flat(sectionOf('start')).marginEnd).toBe(21);
    expect(flat(sectionOf('end')).marginStart).toBe(22);
  });

  it('reads theme.components.Badge.styles under the instance styles', () => {
    render(
      <ThemeScope theme={{ components: { Badge: { styles: { root: { borderStyle: 'dotted' }, label: { letterSpacing: 1 } } } } }}>
        <Badge testID="badge" styles={{ label: { letterSpacing: 5 } }}>
          New
        </Badge>
      </ThemeScope>
    );
    expect(flat(screen.getByTestId('badge')).borderStyle).toBe('dotted');
    expect(flat(screen.getByText('New')).letterSpacing).toBe(5);
  });

  it('calls the function form with the theme and the props', () => {
    const styles = (_theme: unknown, props: BadgeProps) => ({ label: { letterSpacing: props.size === 'lg' ? 4 : 0 } });
    render(
      <Badge size="lg" styles={styles}>
        New
      </Badge>
    );
    expect(flat(screen.getByText('New')).letterSpacing).toBe(4);
  });

  it('uses theme.states.disabledOpacity for a disabled badge when set', () => {
    render(
      <>
        <Badge testID="plain" disabled>
          Off
        </Badge>
        <ThemeScope theme={{ states: { disabledOpacity: 0.3 } }}>
          <Badge testID="faded" disabled>
            Off
          </Badge>
          <Badge testID="enabled">On</Badge>
        </ThemeScope>
      </>
    );
    expect(flat(screen.getByTestId('plain')).opacity).toBe(0.5);
    expect(flat(screen.getByTestId('faded')).opacity).toBe(0.3);
    expect(flat(screen.getByTestId('faded')).backgroundColor).toBe(flat(screen.getByTestId('enabled')).backgroundColor);
  });
});
