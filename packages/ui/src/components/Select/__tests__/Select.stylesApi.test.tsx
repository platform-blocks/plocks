import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { render, screen } from '@testing-library/react-native';

import { DEFAULT_THEME } from '../../../core/theme/defaultTheme';
import { ThemeScope } from '../../../core/theme/ThemeProvider';
import { Select } from '../Select';
import type { SelectProps } from '../Select.types';

const options = [
  { label: 'Option 1', value: '1' },
  { label: 'Option 2', value: '2' },
];

const flat = (node: any) =>
  (StyleSheet.flatten(typeof node.props.style === 'function' ? node.props.style({ pressed: false }) : node.props.style) ||
    {}) as Record<string, unknown>;
const frame = () => screen.getByTestId('select-trigger');
/** The nearest host ancestor of an element. */
const hostParent = (node: any) => {
  let current = node.parent;
  while (current && typeof current.type !== 'string') current = current.parent;
  return current;
};

describe('Select styles API', () => {
  it('applies instance styles to each part, `style` winning over styles.root', () => {
    render(
      <Select
        testID="select"
        label="Sport"
        description="Pick one"
        error="Required"
        options={options}
        defaultValue="1"
        startSection={<Text testID="start">s</Text>}
        style={{ marginTop: 9 }}
        styles={{
          root: { marginTop: 1, minWidth: 123 },
          label: { letterSpacing: 2 },
          description: { letterSpacing: 3 },
          error: { letterSpacing: 4 },
          frame: { borderWidth: 5 },
          input: { letterSpacing: 6 },
          startSection: { paddingEnd: 7 },
          endSection: { paddingStart: 8 },
        }}
      />
    );
    const root = flat(screen.getByTestId('select'));
    expect(root.marginTop).toBe(9);
    expect(root.minWidth).toBe(123);
    expect(flat(screen.getByText('Sport')).letterSpacing).toBe(2);
    expect(flat(screen.getByText('Pick one')).letterSpacing).toBe(3);
    expect(flat(screen.getByText('Required')).letterSpacing).toBe(4);
    expect(flat(frame()).borderWidth).toBe(5);
    expect(flat(screen.getByText('Option 1')).letterSpacing).toBe(6);
    expect(flat(hostParent(screen.getByTestId('start'))).paddingEnd).toBe(7);
    expect(screen.UNSAFE_getAllByProps({ importantForAccessibility: 'no-hide-descendants' }).some((node) => flat(node).paddingStart === 8)).toBe(true);
  });

  it('styles the placeholder text through styles.input', () => {
    render(<Select testID="select" placeholder="Choose" options={options} styles={{ input: { letterSpacing: 6 } }} />);
    expect(flat(screen.getByText('Choose')).letterSpacing).toBe(6);
  });

  it('reads theme.components.Select.styles under the instance styles', () => {
    render(
      <ThemeScope theme={{ components: { Select: { styles: { frame: { borderWidth: 4, borderStyle: 'dashed' } } } } }}>
        <Select testID="select" options={options} styles={{ frame: { borderWidth: 6 } }} />
      </ThemeScope>
    );
    expect(flat(frame()).borderStyle).toBe('dashed');
    expect(flat(frame()).borderWidth).toBe(6);
  });

  it('calls the function form with the theme and the props', () => {
    const styles = (_theme: unknown, props: SelectProps<string>) => ({ frame: { borderWidth: props.required ? 3 : 1 } });
    render(<Select testID="select" required options={options} styles={styles} />);
    expect(flat(frame()).borderWidth).toBe(3);
  });

  it('grays out when disabled unless the theme sets states.disabledOpacity', () => {
    const plain = render(<Select testID="select" label="Sport" options={options} defaultValue="1" disabled />);
    expect(flat(frame()).backgroundColor).toBe(DEFAULT_THEME.backgrounds.disabled);
    expect(flat(screen.getByText('Option 1')).color).toBe(DEFAULT_THEME.text.disabled);
    expect(flat(screen.getByTestId('select')).opacity).toBeUndefined();
    plain.unmount();

    render(
      <ThemeScope theme={{ states: { disabledOpacity: 0.4 } }}>
        <Select testID="select" label="Sport" options={options} defaultValue="1" disabled />
      </ThemeScope>
    );
    expect(flat(frame()).backgroundColor).toBe(DEFAULT_THEME.backgrounds.surface);
    expect(flat(screen.getByText('Option 1')).color).toBe(DEFAULT_THEME.text.primary);
    expect(flat(screen.getByTestId('select')).opacity).toBe(0.4);
  });
});
