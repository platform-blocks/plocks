import React from 'react';
import { StyleSheet, TextInput } from 'react-native';
import { render, screen } from '@testing-library/react-native';

import { DEFAULT_THEME } from '../../../core/theme/defaultTheme';
import { ThemeScope } from '../../../core/theme/ThemeProvider';
import { NumberInput } from '../NumberInput';
import type { NumberInputProps } from '../types';

const flat = (node: any) =>
  (StyleSheet.flatten(typeof node.props.style === 'function' ? node.props.style({ pressed: false }) : node.props.style) ||
    {}) as Record<string, unknown>;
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

describe('NumberInput styles API', () => {
  it('applies instance styles to the field parts and the step controls', () => {
    render(
      <NumberInput
        label="Qty"
        defaultValue={3}
        withControls
        hideControlsOnMobile={false}
        styles={{
          label: { letterSpacing: 2 },
          frame: { borderWidth: 5 },
          input: { letterSpacing: 6 },
          controls: { marginStart: 7 },
          control: { paddingHorizontal: 9 },
        }}
      />
    );
    expect(flat(screen.getByText('Qty')).letterSpacing).toBe(2);
    expect(flat(getFrame()).borderWidth).toBe(5);
    expect(flat(getInput()).letterSpacing).toBe(6);
    const up = screen.getByLabelText('Increase value');
    const down = screen.getByLabelText('Decrease value');
    expect(flat(up).paddingHorizontal).toBe(9);
    expect(flat(down).paddingHorizontal).toBe(9);
    expect(flat(hostParent(up)).marginStart).toBe(7);
  });

  it('styles the side buttons through styles.control', () => {
    render(<NumberInput label="Qty" defaultValue={3} withSideButtons styles={{ control: { paddingHorizontal: 9 } }} />);
    expect(flat(screen.getByLabelText('Increase value')).paddingHorizontal).toBe(9);
    expect(flat(screen.getByLabelText('Decrease value')).paddingHorizontal).toBe(9);
  });

  it('reads theme.components.NumberInput.styles under the instance styles', () => {
    render(
      <ThemeScope theme={{ components: { NumberInput: { styles: { frame: { borderWidth: 4 }, input: { letterSpacing: 1 } } } } }}>
        <NumberInput label="Qty" styles={{ input: { letterSpacing: 5 } }} />
      </ThemeScope>
    );
    expect(flat(getFrame()).borderWidth).toBe(4);
    expect(flat(getInput()).letterSpacing).toBe(5);
  });

  it('calls the function form with the theme and the props', () => {
    const styles = (_theme: unknown, props: NumberInputProps) => ({ frame: { borderWidth: props.max === 10 ? 3 : 1 } });
    render(<NumberInput label="Qty" max={10} styles={styles} />);
    expect(flat(getFrame()).borderWidth).toBe(3);
  });

  it('grays out when disabled unless the theme sets states.disabledOpacity', () => {
    const plain = render(<NumberInput testID="qty" label="Qty" defaultValue={3} withSideButtons disabled />);
    expect(flat(getFrame()).backgroundColor).toBe(DEFAULT_THEME.backgrounds.disabled);
    expect(flat(screen.getByLabelText('Increase value')).opacity).toBe(0.4);
    expect(flat(plain.toJSON() as any).opacity).toBeUndefined();
    plain.unmount();

    const faded = render(
      <ThemeScope theme={{ states: { disabledOpacity: 0.4 } }}>
        <NumberInput testID="qty" label="Qty" defaultValue={3} withSideButtons disabled />
      </ThemeScope>
    );
    expect(flat(getFrame()).backgroundColor).toBe(DEFAULT_THEME.backgrounds.surface);
    expect(flat(getInput()).color).toBe(DEFAULT_THEME.text.primary);
    expect(flat(screen.getByLabelText('Increase value')).opacity).toBeUndefined();
    expect(flat(faded.toJSON() as any).opacity).toBe(0.4);
  });
});
