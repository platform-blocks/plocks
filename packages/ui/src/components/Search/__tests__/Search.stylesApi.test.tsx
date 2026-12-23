import React from 'react';
import { StyleSheet, TextInput } from 'react-native';
import { render, screen } from '@testing-library/react-native';

import { DEFAULT_THEME } from '../../../core/theme/defaultTheme';
import { ThemeScope } from '../../../core/theme/ThemeProvider';
import { Search } from '../Search';
import type { SearchProps } from '../types';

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

const input = () => screen.UNSAFE_getByType(TextInput);
const frame = () => closest(input().parent, 'borderColor');

describe('Search styles API', () => {
  it('applies instance styles to the parts of the input', () => {
    const { toJSON } = render(
      <Search
        testID="search"
        style={{ marginTop: 9 }}
        styles={{ root: { marginTop: 1, marginBottom: 2 }, frame: { borderWidth: 5 }, input: { letterSpacing: 6 }, startSection: { paddingEnd: 7 } }}
      />
    );
    expect(flat(frame()).borderWidth).toBe(5);
    expect(flat(input()).letterSpacing).toBe(6);
    expect(withStyle(toJSON(), 'paddingEnd').some((node) => flat(node).paddingEnd === 7)).toBe(true);
    const root = withStyle(toJSON(), 'marginBottom')[0];
    expect(flat(root).marginBottom).toBe(2);
    expect(flat(root).marginTop).toBe(9);
  });

  it('styles the button and its text in buttonMode, `style` winning over styles.frame', () => {
    const { toJSON } = render(
      <Search
        buttonMode
        testID="search"
        placeholder="Find"
        style={{ borderWidth: 9 }}
        styles={{ root: { marginBottom: 2 }, frame: { borderWidth: 5, borderStyle: 'dashed' }, input: { letterSpacing: 6 } }}
      />
    );
    expect(flat(screen.getByTestId('search')).borderStyle).toBe('dashed');
    expect(flat(screen.getByTestId('search')).borderWidth).toBe(9);
    expect(flat(screen.getByText('Find')).letterSpacing).toBe(6);
    expect(flat(toJSON() as Json).marginBottom).toBe(2);
  });

  it('reads theme.components.Search.styles under the instance styles', () => {
    render(
      <ThemeScope theme={{ components: { Search: { styles: { frame: { borderWidth: 4 }, input: { letterSpacing: 1 } } } } }}>
        <Search styles={{ input: { letterSpacing: 5 } }} />
      </ThemeScope>
    );
    expect(flat(frame()).borderWidth).toBe(4);
    expect(flat(input()).letterSpacing).toBe(5);
  });

  it('calls the function form with the theme and the props', () => {
    const styles = (_theme: unknown, props: SearchProps) => ({ frame: { borderWidth: props.loading ? 3 : 1 } });
    render(<Search loading styles={styles} />);
    expect(flat(frame()).borderWidth).toBe(3);
  });

  it('grays out when disabled unless the theme sets states.disabledOpacity', () => {
    const plain = render(<Search disabled />);
    expect(flat(frame()).backgroundColor).toBe(DEFAULT_THEME.backgrounds.disabled);
    expect(dims(plain.toJSON())).toEqual([]);
    plain.unmount();

    const faded = render(
      <ThemeScope theme={FADE}>
        <Search disabled />
      </ThemeScope>
    );
    expect(flat(frame()).backgroundColor).toBe(DEFAULT_THEME.backgrounds.surface);
    expect(flat(input()).color).toBe(DEFAULT_THEME.text.primary);
    expect(dims(faded.toJSON())).toEqual([0.4]);
  });

  it('fades a disabled buttonMode launcher only when the theme sets states.disabledOpacity', () => {
    const plain = render(<Search buttonMode disabled testID="search" />);
    expect(flat(screen.getByTestId('search')).opacity).toBeUndefined();
    plain.unmount();

    render(
      <ThemeScope theme={FADE}>
        <Search buttonMode disabled testID="search" />
      </ThemeScope>
    );
    expect(flat(screen.getByTestId('search')).opacity).toBe(0.4);
  });
});
