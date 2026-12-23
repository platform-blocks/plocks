import React from 'react';
import { StyleSheet, TextInput } from 'react-native';
import { render, screen } from '@testing-library/react-native';

import { DEFAULT_THEME } from '../../../core/theme/defaultTheme';
import { ThemeScope } from '../../../core/theme/ThemeProvider';
import { PhoneInput } from '../PhoneInput';
import type { PhoneInputProps } from '../types';

type Json = { type?: string; props?: { style?: unknown; testID?: string }; children?: unknown[] };
const flat = (node: any) =>
  (StyleSheet.flatten(typeof node?.props?.style === 'function' ? node.props.style({ pressed: false }) : node?.props?.style) ||
    {}) as Record<string, any>;
/** Every node of a rendered JSON tree whose flattened style has `key`. */
const withStyle = (node: unknown, key: string): Json[] => {
  if (!node || typeof node !== 'object') return [];
  if (Array.isArray(node)) return node.flatMap((child) => withStyle(child, key));
  const json = node as Json;
  return [...(flat(json)[key] !== undefined ? [json] : []), ...(json.children ?? []).flatMap((c) => withStyle(c, key))];
};
/** Opacities below 1 anywhere in the tree (what dims the component). */
const dims = (tree: unknown) => withStyle(tree, 'opacity').map((node) => flat(node).opacity).filter((value) => value < 1);
/** The nearest ancestor (or the node itself) whose flattened style has `key`. */
const closest = (node: any, key: string) => {
  let current = node;
  while (current && flat(current)[key] === undefined) current = current.parent;
  return current;
};
const FADE = { states: { disabledOpacity: 0.4 } };

const input = () => screen.getByTestId('phone');
const frame = () => closest(input().parent, 'borderColor');

describe('PhoneInput styles API', () => {
  it('applies instance styles to each part, `style` winning over styles.root', () => {
    const { toJSON } = render(
      <PhoneInput
        testID="phone"
        label="Phone"
        description="Mobile"
        error="Required"
        style={{ marginTop: 9 }}
        styles={{
          root: { marginTop: 1, marginBottom: 2 },
          label: { letterSpacing: 2 },
          description: { letterSpacing: 3 },
          error: { letterSpacing: 4 },
          frame: { borderWidth: 5 },
          input: { letterSpacing: 6 },
          startSection: { paddingEnd: 7 },
          dialCode: { letterSpacing: 8 },
        }}
      />
    );
    const root = flat(toJSON() as Json);
    expect(root.marginTop).toBe(9);
    expect(root.marginBottom).toBe(2);
    expect(flat(screen.getByText('Phone')).letterSpacing).toBe(2);
    expect(flat(screen.getByText('Mobile')).letterSpacing).toBe(3);
    expect(flat(screen.getByText('Required')).letterSpacing).toBe(4);
    expect(flat(frame()).borderWidth).toBe(5);
    expect(flat(input()).letterSpacing).toBe(6);
    expect(flat(closest(screen.getByText('+1'), 'paddingEnd')).paddingEnd).toBe(7);
    expect(flat(screen.getByText('+1')).letterSpacing).toBe(8);
  });

  it('styles the extension wrapper through styles.endSection', () => {
    const { toJSON } = render(<PhoneInput testID="phone" withExtension styles={{ endSection: { paddingStart: 8 } }} />);
    expect(screen.UNSAFE_getAllByType(TextInput)).toHaveLength(2);
    expect(withStyle(toJSON(), 'paddingStart').some((node) => flat(node).paddingStart === 8)).toBe(true);
  });

  it('reads theme.components.PhoneInput.styles under the instance styles', () => {
    render(
      <ThemeScope theme={{ components: { PhoneInput: { styles: { frame: { borderWidth: 4 }, input: { letterSpacing: 1 } } } } }}>
        <PhoneInput testID="phone" styles={{ input: { letterSpacing: 5 } }} />
      </ThemeScope>
    );
    expect(flat(frame()).borderWidth).toBe(4);
    expect(flat(input()).letterSpacing).toBe(5);
  });

  it('calls the function form with the theme and the props', () => {
    const styles = (_theme: unknown, props: PhoneInputProps) => ({ frame: { borderWidth: props.required ? 3 : 1 } });
    render(<PhoneInput testID="phone" required styles={styles} />);
    expect(flat(frame()).borderWidth).toBe(3);
  });

  it('grays out when disabled unless the theme sets states.disabledOpacity', () => {
    const plain = render(<PhoneInput testID="phone" label="Phone" disabled />);
    expect(flat(frame()).backgroundColor).toBe(DEFAULT_THEME.backgrounds.disabled);
    expect(dims(plain.toJSON())).toEqual([]);
    plain.unmount();

    const faded = render(
      <ThemeScope theme={FADE}>
        <PhoneInput testID="phone" label="Phone" disabled />
      </ThemeScope>
    );
    expect(flat(frame()).backgroundColor).toBe(DEFAULT_THEME.backgrounds.surface);
    expect(flat(input()).color).toBe(DEFAULT_THEME.text.primary);
    expect(flat(screen.getByText('Phone')).color).toBe(DEFAULT_THEME.text.primary);
    expect(dims(faded.toJSON())).toEqual([0.4]);
  });
});
