import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { render, screen } from '@testing-library/react-native';

import { ThemeScope } from '../../../core/theme/ThemeProvider';
import { Card } from '../Card';
import type { CardProps } from '../types';

const flat = (node: any) =>
  (StyleSheet.flatten(typeof node.props.style === 'function' ? node.props.style({ pressed: false }) : node.props.style) ||
    {}) as Record<string, unknown>;

describe('Card styles API', () => {
  it('applies styles.root under `style`, and styles.section to every section', () => {
    render(
      <Card testID="card" style={{ borderWidth: 9 }} styles={{ root: { borderWidth: 3, borderStyle: 'dashed' }, section: { paddingTop: 7 } }}>
        <Card.Section testID="first">
          <Text>Header</Text>
        </Card.Section>
        <Card.Section testID="second" style={{ paddingTop: 11 }}>
          <Text>Footer</Text>
        </Card.Section>
      </Card>
    );
    const root = flat(screen.getByTestId('card'));
    expect(root.borderWidth).toBe(9);
    expect(root.borderStyle).toBe('dashed');
    expect(flat(screen.getByTestId('first')).paddingTop).toBe(7);
    expect(flat(screen.getByTestId('second')).paddingTop).toBe(11);
  });

  it('reads theme.components.Card.styles under the instance styles', () => {
    render(
      <ThemeScope theme={{ components: { Card: { styles: { root: { borderStyle: 'dotted', borderWidth: 4 } } } } }}>
        <Card testID="card" styles={{ root: { borderWidth: 6 } }}>
          <Text>Body</Text>
        </Card>
      </ThemeScope>
    );
    const root = flat(screen.getByTestId('card'));
    expect(root.borderStyle).toBe('dotted');
    expect(root.borderWidth).toBe(6);
  });

  it('calls the function form with the theme and the props', () => {
    const styles = (_theme: unknown, props: CardProps) => ({ root: { borderWidth: props.variant === 'outline' ? 5 : 0 } });
    render(
      <Card testID="card" variant="outline" styles={styles}>
        <Text>Body</Text>
      </Card>
    );
    expect(flat(screen.getByTestId('card')).borderWidth).toBe(5);
  });

  it('uses theme.states.disabledOpacity for a disabled pressable card when set', () => {
    render(
      <>
        <Card testID="plain" disabled onPress={() => {}}>
          <Text>Off</Text>
        </Card>
        <ThemeScope theme={{ states: { disabledOpacity: 0.3 } }}>
          <Card testID="faded" disabled onPress={() => {}}>
            <Text>Off</Text>
          </Card>
        </ThemeScope>
      </>
    );
    expect(flat(screen.getByTestId('plain')).opacity).toBe(0.5);
    expect(flat(screen.getByTestId('faded')).opacity).toBe(0.3);
  });
});
