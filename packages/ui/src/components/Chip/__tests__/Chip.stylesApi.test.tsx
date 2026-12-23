import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { render, screen } from '@testing-library/react-native';

import { ThemeScope } from '../../../core/theme/ThemeProvider';
import { Chip } from '../Chip';
import type { ChipProps } from '../types';

const flat = (node: any) => (StyleSheet.flatten(node?.props?.style) || {}) as Record<string, unknown>;
const hostParent = (node: any) => {
  let current = node.parent;
  while (current && typeof current.type !== 'string') current = current.parent;
  return current;
};
/** Every flattened style in a rendered JSON tree. */
const allStyles = (node: any): Record<string, unknown>[] =>
  !node || typeof node !== 'object'
    ? []
    : Array.isArray(node)
      ? node.flatMap(allStyles)
      : [flat(node), ...(node.children ?? []).flatMap(allStyles)];

describe('Chip styles API', () => {
  it('applies instance styles to each part, `style` winning over styles.root', () => {
    const { toJSON } = render(
      <Chip
        testID="chip"
        dot
        startSection={<Text testID="start">s</Text>}
        endSection={<Text testID="end">e</Text>}
        style={{ borderWidth: 9 }}
        styles={{
          root: { borderWidth: 3, borderStyle: 'dashed' },
          label: { letterSpacing: 2 },
          dot: { borderRadius: 0, marginTop: 17 },
          startSection: { marginEnd: 21 },
          endSection: { marginStart: 22 },
        }}
      >
        Tag
      </Chip>
    );
    const root = flat(screen.getByTestId('chip'));
    expect(root.borderWidth).toBe(9);
    expect(root.borderStyle).toBe('dashed');
    expect(flat(screen.getByText('Tag')).letterSpacing).toBe(2);
    expect(flat(hostParent(screen.getByTestId('start'))).marginEnd).toBe(21);
    expect(flat(hostParent(screen.getByTestId('end'))).marginStart).toBe(22);
    const dot = allStyles(toJSON()).find((style) => style.marginTop === 17);
    expect(dot).toMatchObject({ borderRadius: 0 });
    expect(dot?.width).toBe(dot?.height);
  });

  it('reads theme.components.Chip.styles under the instance styles', () => {
    render(
      <ThemeScope theme={{ components: { Chip: { styles: { root: { borderStyle: 'dotted' }, label: { letterSpacing: 1 } } } } }}>
        <Chip testID="chip" styles={{ label: { letterSpacing: 5 } }}>
          Tag
        </Chip>
      </ThemeScope>
    );
    expect(flat(screen.getByTestId('chip')).borderStyle).toBe('dotted');
    expect(flat(screen.getByText('Tag')).letterSpacing).toBe(5);
  });

  it('calls the function form with the theme and the props', () => {
    const styles = (_theme: unknown, props: ChipProps) => ({ label: { letterSpacing: props.checked ? 4 : 0 } });
    render(
      <Chip checked onChange={() => {}} styles={styles}>
        Tag
      </Chip>
    );
    expect(flat(screen.getByText('Tag')).letterSpacing).toBe(4);
  });

  it('uses theme.states.disabledOpacity for a disabled chip when set', () => {
    render(
      <>
        <Chip testID="plain" disabled>
          Off
        </Chip>
        <ThemeScope theme={{ states: { disabledOpacity: 0.3 } }}>
          <Chip testID="faded" disabled>
            Off
          </Chip>
          <Chip testID="enabled">On</Chip>
        </ThemeScope>
      </>
    );
    expect(flat(screen.getByTestId('plain')).opacity).toBe(0.5);
    expect(flat(screen.getByTestId('faded')).opacity).toBe(0.3);
    expect(flat(screen.getByTestId('faded')).backgroundColor).toBe(flat(screen.getByTestId('enabled')).backgroundColor);
  });
});
