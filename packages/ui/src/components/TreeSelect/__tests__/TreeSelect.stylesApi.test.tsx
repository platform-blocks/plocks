import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { render, screen } from '@testing-library/react-native';

import { DEFAULT_THEME } from '../../../core/theme/defaultTheme';
import { ThemeScope } from '../../../core/theme/ThemeProvider';
import { TreeSelect } from '../TreeSelect';
import type { TreeSelectProps } from '../types';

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

const data = [
  { id: 'apple', label: 'Apple' },
  { id: 'pear', label: 'Pear' },
];
const frame = () => closest(screen.getByText('Pick food'), 'borderColor');

describe('TreeSelect styles API', () => {
  it('applies instance styles to each part, `style` winning over styles.root', () => {
    render(
      <TreeSelect
        testID="tree"
        label="Food"
        description="Fruit"
        error="Required"
        placeholder="Pick food"
        data={data}
        startSection={<Text testID="start">s</Text>}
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
        }}
      />
    );
    const root = flat(screen.getByTestId('tree'));
    expect(root.marginTop).toBe(9);
    expect(root.marginBottom).toBe(2);
    expect(flat(screen.getByText('Food')).letterSpacing).toBe(2);
    expect(flat(screen.getByText('Fruit')).letterSpacing).toBe(3);
    expect(flat(screen.getByText('Required')).letterSpacing).toBe(4);
    expect(flat(frame()).borderWidth).toBe(5);
    expect(flat(screen.getByText('Pick food')).letterSpacing).toBe(6);
    expect(flat(closest(screen.getByTestId('start'), 'paddingEnd')).paddingEnd).toBe(7);
    expect(withStyle(screen.toJSON(), 'paddingStart').some((node) => flat(node).paddingStart === 8)).toBe(true);
  });

  it('styles the pills of a multiple select', () => {
    render(
      <TreeSelect
        mode="multiple"
        data={data}
        defaultValue={['apple', 'pear']}
        styles={{ pills: { columnGap: 11 }, pill: { borderWidth: 3 } }}
      />
    );
    const pill = closest(screen.getByText('Apple ×'), 'borderRadius');
    expect(flat(pill).borderWidth).toBe(3);
    expect(flat(pill).borderRadius).toBe(12);
    expect(flat(closest(pill, 'flexWrap')).columnGap).toBe(11);
  });

  it('reads theme.components.TreeSelect.styles under the instance styles', () => {
    render(
      <ThemeScope theme={{ components: { TreeSelect: { styles: { frame: { borderWidth: 4, borderStyle: 'dashed' } } } } }}>
        <TreeSelect placeholder="Pick food" data={data} styles={{ frame: { borderWidth: 6 } }} />
      </ThemeScope>
    );
    expect(flat(frame()).borderStyle).toBe('dashed');
    expect(flat(frame()).borderWidth).toBe(6);
  });

  it('calls the function form with the theme and the props', () => {
    const styles = (_theme: unknown, props: TreeSelectProps) => ({ frame: { borderWidth: props.required ? 3 : 1 } });
    render(<TreeSelect required placeholder="Pick food" data={data} styles={styles} />);
    expect(flat(frame()).borderWidth).toBe(3);
  });

  it('grays out when disabled unless the theme sets states.disabledOpacity', () => {
    const plain = render(<TreeSelect testID="tree" label="Food" placeholder="Pick food" data={data} disabled />);
    expect(flat(frame()).backgroundColor).toBe(DEFAULT_THEME.backgrounds.disabled);
    expect(flat(screen.getByTestId('tree')).opacity).toBeUndefined();
    plain.unmount();

    const faded = render(
      <ThemeScope theme={FADE}>
        <TreeSelect testID="tree" label="Food" placeholder="Pick food" data={data} disabled />
      </ThemeScope>
    );
    expect(flat(frame()).backgroundColor).toBe(DEFAULT_THEME.backgrounds.surface);
    expect(flat(screen.getByText('Food')).color).toBe(DEFAULT_THEME.text.primary);
    expect(dims(faded.toJSON())).toEqual([0.4]);
  });
});
