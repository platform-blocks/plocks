import React from 'react';
import { StyleSheet, Text, TextInput } from 'react-native';
import { render, screen } from '@testing-library/react-native';

import { DEFAULT_THEME } from '../../../core/theme/defaultTheme';
import { ThemeScope } from '../../../core/theme/ThemeProvider';
import { TextArea } from '../TextArea';
import type { TextAreaProps } from '../types';

const flat = (node: any) => (StyleSheet.flatten(node.props.style) || {}) as Record<string, unknown>;
const getInput = () => screen.UNSAFE_getByType(TextInput);
/** The frame is the nearest ancestor of the TextInput that draws a border. */
const getFrame = () => {
  let node: any = getInput().parent;
  while (node && flat(node).borderColor === undefined) node = node.parent;
  return node;
};
const hostParent = (node: any) => {
  let current = node.parent;
  while (current && typeof current.type !== 'string') current = current.parent;
  return current;
};

describe('TextArea styles API', () => {
  it('applies instance styles to each part, `style` winning over styles.root', () => {
    render(
      <TextArea
        testID="area"
        label="Notes"
        description="Optional"
        error="Too short"
        defaultValue="hi"
        maxLength={10}
        showCharCounter
        startSection={<Text testID="start">s</Text>}
        endSection={<Text testID="end">e</Text>}
        bottomSection={<Text>tools</Text>}
        style={{ marginTop: 9 }}
        styles={{
          root: { marginTop: 1, marginBottom: 2 },
          label: { letterSpacing: 2 },
          description: { letterSpacing: 3 },
          error: { letterSpacing: 4 },
          frame: { borderWidth: 5 },
          input: { letterSpacing: 6 },
          startSection: { paddingEnd: 7 },
          endSection: { paddingStart: 8 },
          bottomSection: { marginTop: 10 },
          counter: { letterSpacing: 11 },
        }}
      />
    );
    const root = flat(screen.getByTestId('area'));
    expect(root.marginTop).toBe(9);
    expect(root.marginBottom).toBe(2);
    expect(flat(screen.getByText('Notes')).letterSpacing).toBe(2);
    expect(flat(screen.getByText('Optional')).letterSpacing).toBe(3);
    expect(flat(screen.getByText('Too short')).letterSpacing).toBe(4);
    expect(flat(getFrame()).borderWidth).toBe(5);
    expect(flat(getInput()).letterSpacing).toBe(6);
    expect(flat(hostParent(screen.getByTestId('start'))).paddingEnd).toBe(7);
    expect(flat(hostParent(screen.getByTestId('end'))).paddingStart).toBe(8);
    expect(flat(screen.getByTestId('area-bottom-section')).marginTop).toBe(10);
    expect(flat(screen.getByText('2/10')).letterSpacing).toBe(11);
  });

  it('reads theme.components.TextArea.styles under the instance styles', () => {
    render(
      <ThemeScope theme={{ components: { TextArea: { styles: { frame: { borderWidth: 4 }, input: { letterSpacing: 1 } } } } }}>
        <TextArea styles={{ input: { letterSpacing: 5 } }} />
      </ThemeScope>
    );
    expect(flat(getFrame()).borderWidth).toBe(4);
    expect(flat(getInput()).letterSpacing).toBe(5);
  });

  it('calls the function form with the theme and the props', () => {
    const styles = (_theme: unknown, props: TextAreaProps) => ({ frame: { borderWidth: (props.rows ?? 0) > 4 ? 3 : 1 } });
    render(<TextArea rows={6} styles={styles} />);
    expect(flat(getFrame()).borderWidth).toBe(3);
  });

  it('grays out when disabled unless the theme sets states.disabledOpacity', () => {
    const plain = render(<TextArea testID="area" label="Notes" disabled />);
    expect(flat(getFrame()).backgroundColor).toBe(DEFAULT_THEME.backgrounds.disabled);
    expect(flat(screen.getByTestId('area')).opacity).toBeUndefined();
    plain.unmount();

    render(
      <ThemeScope theme={{ states: { disabledOpacity: 0.4 } }}>
        <TextArea testID="area" label="Notes" disabled />
      </ThemeScope>
    );
    expect(flat(getFrame()).backgroundColor).toBe(DEFAULT_THEME.backgrounds.surface);
    expect(flat(getInput()).color).toBe(DEFAULT_THEME.text.primary);
    expect(flat(screen.getByTestId('area')).opacity).toBe(0.4);
  });
});
