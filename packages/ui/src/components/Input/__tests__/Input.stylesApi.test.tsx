import React from 'react';
import { StyleSheet, Text, TextInput } from 'react-native';
import { render, screen } from '@testing-library/react-native';

import { DEFAULT_THEME } from '../../../core/theme/defaultTheme';
import { ThemeScope } from '../../../core/theme/ThemeProvider';
import { Input } from '../Input';
import type { InputProps } from '../types';

const flat = (element: any) => StyleSheet.flatten(element.props.style);
const getInput = () => screen.UNSAFE_getByType(TextInput);
/** The frame is the nearest ancestor of the TextInput that draws a border. */
const getFrame = () => {
  let node: any = getInput().parent;
  while (node && flat(node)?.borderColor === undefined) node = node.parent;
  return node;
};

describe('Input styles API', () => {
  it('applies instance styles to each part', () => {
    render(
      <Input
        testID="field"
        label="Email"
        description="Work address"
        error="Required"
        startSection={<Text testID="start">@</Text>}
        endSection={<Text testID="end">!</Text>}
        styles={{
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
    expect(flat(screen.getByText('Email')).letterSpacing).toBe(2);
    expect(flat(screen.getByText('Work address')).letterSpacing).toBe(3);
    expect(flat(screen.getByText('Required')).letterSpacing).toBe(4);
    expect(flat(getFrame()).borderWidth).toBe(5);
    expect(flat(getInput()).letterSpacing).toBe(6);
    expect(flat(screen.getByTestId('start').parent!.parent!).paddingEnd).toBe(7);
    expect(flat(screen.getByTestId('end').parent!.parent!).paddingStart).toBe(8);
  });

  it('styles the helper text and lets `style` win over styles.root', () => {
    const { toJSON } = render(
      <Input helperText="Hint" styles={{ helperText: { letterSpacing: 9 }, root: { marginBottom: 1, marginTop: 2 } }} style={{ marginBottom: 3 }} />
    );
    expect(flat(screen.getByText('Hint')).letterSpacing).toBe(9);
    const root = StyleSheet.flatten((toJSON() as any).props.style);
    expect(root.marginBottom).toBe(3);
    expect(root.marginTop).toBe(2);
  });

  it('reads theme.components.Input.styles under the instance styles', () => {
    render(
      <ThemeScope theme={{ components: { Input: { styles: { frame: { borderWidth: 4 }, input: { letterSpacing: 1 } } } } }}>
        <Input styles={{ input: { letterSpacing: 5 } }} />
      </ThemeScope>
    );
    expect(flat(getFrame()).borderWidth).toBe(4);
    expect(flat(getInput()).letterSpacing).toBe(5);
  });

  it('calls the function form with the theme and the props', () => {
    const styles = (_theme: unknown, props: InputProps) => ({ frame: { borderWidth: props.required ? 3 : 1 } });
    render(<Input required styles={styles} />);
    expect(flat(getFrame()).borderWidth).toBe(3);
  });

  it('grays out when disabled unless the theme sets states.disabledOpacity', () => {
    const { toJSON, unmount } = render(<Input label="Name" disabled />);
    expect(flat(getFrame()).backgroundColor).toBe(DEFAULT_THEME.backgrounds.disabled);
    expect(StyleSheet.flatten((toJSON() as any).props.style).opacity).toBeUndefined();
    unmount();

    const faded = render(
      <ThemeScope theme={{ states: { disabledOpacity: 0.4 } }}>
        <Input label="Name" disabled />
      </ThemeScope>
    );
    expect(flat(getFrame()).backgroundColor).toBe(DEFAULT_THEME.backgrounds.surface);
    expect(flat(getInput()).color).toBe(DEFAULT_THEME.text.primary);
    expect(flat(screen.getByText('Name')).color).toBe(DEFAULT_THEME.text.primary);
    expect(StyleSheet.flatten((faded.toJSON() as any).props.style).opacity).toBe(0.4);
  });
});
