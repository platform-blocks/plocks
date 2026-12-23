import React from 'react';
import { StyleSheet } from 'react-native';
import { render, screen } from '@testing-library/react-native';

import { DEFAULT_THEME } from '../../../core/theme/defaultTheme';
import { ThemeScope } from '../../../core/theme/ThemeProvider';
import { PinInput } from '../PinInput';
import type { PinInputProps } from '../types';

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

const cellInput = (index = 0) => screen.getByTestId(`pin-cell-${index}`);
const cell = (index = 0) => closest(cellInput(index).parent, 'borderColor');

describe('PinInput styles API', () => {
  it('applies instance styles to each part, `style` winning over styles.root', () => {
    render(
      <PinInput
        testID="pin"
        label="Code"
        description="From the SMS"
        error="Required"
        style={{ marginTop: 9 }}
        styles={{
          root: { marginTop: 1, marginBottom: 2 },
          label: { letterSpacing: 2 },
          description: { letterSpacing: 3 },
          error: { letterSpacing: 4 },
          cells: { columnGap: 21 },
          cell: { borderWidth: 5 },
          input: { letterSpacing: 6 },
        }}
      />
    );
    const root = flat(screen.getByTestId('pin'));
    expect(root.marginTop).toBe(9);
    expect(root.marginBottom).toBe(2);
    expect(flat(screen.getByText('Code')).letterSpacing).toBe(2);
    expect(flat(screen.getByText('From the SMS')).letterSpacing).toBe(3);
    expect(flat(screen.getByText('Required')).letterSpacing).toBe(4);
    expect(flat(cell(0)).borderWidth).toBe(5);
    expect(flat(cell(3)).borderWidth).toBe(5);
    expect(flat(cellInput(2)).letterSpacing).toBe(6);
    expect(flat(closest(cell(0).parent, 'columnGap')).columnGap).toBe(21);
  });

  it('reads theme.components.PinInput.styles under the instance styles', () => {
    render(
      <ThemeScope theme={{ components: { PinInput: { styles: { cell: { borderWidth: 4, borderStyle: 'dashed' } } } } }}>
        <PinInput testID="pin" styles={{ cell: { borderWidth: 6 } }} />
      </ThemeScope>
    );
    expect(flat(cell()).borderStyle).toBe('dashed');
    expect(flat(cell()).borderWidth).toBe(6);
  });

  it('calls the function form with the theme and the props', () => {
    const styles = (_theme: unknown, props: PinInputProps) => ({ cell: { borderWidth: props.mask ? 3 : 1 } });
    render(<PinInput testID="pin" mask styles={styles} />);
    expect(flat(cell()).borderWidth).toBe(3);
  });

  it('grays out when disabled unless the theme sets states.disabledOpacity', () => {
    const plain = render(<PinInput testID="pin" label="Code" disabled />);
    expect(flat(cell()).backgroundColor).toBe(DEFAULT_THEME.backgrounds.disabled);
    expect(flat(screen.getByTestId('pin')).opacity).toBeUndefined();
    plain.unmount();

    const faded = render(
      <ThemeScope theme={FADE}>
        <PinInput testID="pin" label="Code" disabled />
      </ThemeScope>
    );
    expect(flat(cell()).backgroundColor).toBe(DEFAULT_THEME.backgrounds.surface);
    expect(flat(cellInput()).color).toBe(DEFAULT_THEME.text.primary);
    expect(flat(screen.getByText('Code')).color).toBe(DEFAULT_THEME.text.primary);
    expect(dims(faded.toJSON())).toEqual([0.4]);
  });
});
