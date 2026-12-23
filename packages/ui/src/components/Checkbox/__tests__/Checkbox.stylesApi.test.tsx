import React from 'react';
import { StyleSheet } from 'react-native';
import { configure, render } from '@testing-library/react-native';

import { DEFAULT_THEME } from '../../../core/theme/defaultTheme';
import { ThemeScope } from '../../../core/theme/ThemeProvider';
import { Checkbox } from '../Checkbox';
import type { CheckboxProps } from '../types';

configure({ defaultIncludeHiddenElements: true });

type Json = { type?: string; props?: { style?: unknown; testID?: string }; children?: unknown[] };
const flat = (node: { props?: { style?: unknown } }) =>
  (StyleSheet.flatten(node.props?.style as never) || {}) as Record<string, unknown>;

/** Every node of a rendered JSON tree whose flattened style has `key`. */
const withStyle = (node: unknown, key: string): Json[] => {
  if (!node || typeof node !== 'object') return [];
  if (Array.isArray(node)) return node.flatMap((child) => withStyle(child, key));
  const json = node as Json;
  return [...(flat(json)[key] !== undefined ? [json] : []), ...(json.children ?? []).flatMap((c) => withStyle(c, key))];
};

/** The drawn box: the only 2px-bordered node. */
const boxOf = (tree: unknown) => withStyle(tree, 'borderWidth').find((node) => flat(node).borderWidth === 2)!;

describe('Checkbox styles API', () => {
  it('applies instance styles to each part', () => {
    const { toJSON, getByText, getByTestId } = render(
      <Checkbox
        testID="control"
        label="Terms"
        description="Read them"
        error="Required"
        style={{ marginTop: 9 }}
        styles={{
          root: { marginTop: 1, marginBottom: 2 },
          body: { columnGap: 13 },
          control: { marginStart: 3 },
          indicator: { borderStyle: 'dashed' },
          label: { letterSpacing: 4 },
          description: { letterSpacing: 5 },
          error: { letterSpacing: 6 },
        }}
      />
    );
    const root = flat(toJSON() as Json);
    expect(root.marginTop).toBe(9);
    expect(root.marginBottom).toBe(2);
    expect(withStyle(toJSON(), 'columnGap')).toHaveLength(1);
    expect(flat(getByTestId('control')).marginStart).toBe(3);
    expect(flat(boxOf(toJSON())).borderStyle).toBe('dashed');
    expect(flat(getByText('Terms')).letterSpacing).toBe(4);
    expect(flat(getByText('Read them')).letterSpacing).toBe(5);
    expect(flat(getByText('Required')).letterSpacing).toBe(6);
  });

  it('reads theme.components.Checkbox.styles under the instance styles', () => {
    const { toJSON, getByText } = render(
      <ThemeScope
        theme={{ components: { Checkbox: { styles: { indicator: { borderStyle: 'dotted' }, label: { letterSpacing: 1 } } } } }}
      >
        <Checkbox label="Terms" styles={{ label: { letterSpacing: 7 } }} />
      </ThemeScope>
    );
    expect(flat(boxOf(toJSON())).borderStyle).toBe('dotted');
    expect(flat(getByText('Terms')).letterSpacing).toBe(7);
  });

  it('calls the function form with the theme and the props', () => {
    const styles = (_theme: unknown, props: CheckboxProps) => ({ label: { letterSpacing: props.checked ? 2 : 0 } });
    const { getByText } = render(<Checkbox label="Terms" checked onChange={() => {}} styles={styles} />);
    expect(flat(getByText('Terms')).letterSpacing).toBe(2);
  });

  it('grays out when disabled unless the theme sets states.disabledOpacity', () => {
    const plain = render(<Checkbox label="Terms" checked disabled onChange={() => {}} />);
    expect(flat(boxOf(plain.toJSON())).backgroundColor).toBe(DEFAULT_THEME.backgrounds.disabled);
    expect(flat(boxOf(plain.toJSON())).opacity).toBe(0.6);
    expect(flat(plain.toJSON() as Json).opacity).toBeUndefined();
    plain.unmount();

    const faded = render(
      <ThemeScope theme={{ states: { disabledOpacity: 0.4 } }}>
        <Checkbox label="Terms" checked disabled onChange={() => {}} />
      </ThemeScope>
    );
    const box = flat(boxOf(faded.toJSON()));
    expect(box.backgroundColor).toBe(DEFAULT_THEME.backgrounds.surface);
    expect(box.borderColor).toBe(DEFAULT_THEME.colors.primary[5]);
    expect(box.opacity).toBe(1);
    expect(flat(faded.toJSON() as Json).opacity).toBe(0.4);
    expect(flat(faded.getByText('Terms')).color).toBe(DEFAULT_THEME.text.primary);
  });
});
