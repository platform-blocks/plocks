import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { DEFAULT_THEME } from '../../../core/theme/defaultTheme';
import { ThemeScope } from '../../../core/theme/ThemeProvider';
import { Cascader } from '../Cascader';
import type { CascaderProps } from '../types';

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

const data = [{ value: 'europe', label: 'Europe', children: [{ value: 'paris', label: 'Paris' }] }];
const frame = () => closest(screen.getByText('Pick a place'), 'borderColor');

describe('Cascader styles API', () => {
  it('applies instance styles to each part, `style` winning over styles.root', () => {
    render(
      <Cascader
        testID="cascader"
        label="Location"
        description="Where"
        error="Required"
        placeholder="Pick a place"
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
          option: { paddingStart: 21 },
        }}
      />
    );
    const root = flat(screen.getByTestId('cascader'));
    expect(root.marginTop).toBe(9);
    expect(root.marginBottom).toBe(2);
    expect(flat(screen.getByText('Location')).letterSpacing).toBe(2);
    expect(flat(screen.getByText('Where')).letterSpacing).toBe(3);
    expect(flat(screen.getByText('Required')).letterSpacing).toBe(4);
    expect(flat(frame()).borderWidth).toBe(5);
    expect(flat(screen.getByText('Pick a place')).letterSpacing).toBe(6);
    expect(flat(closest(screen.getByTestId('start'), 'paddingEnd')).paddingEnd).toBe(7);
    expect(flat(closest(screen.getByTestId('start'), 'borderColor')).borderWidth).toBe(5);
    expect(withStyle(screen.toJSON(), 'paddingStart').some((node) => flat(node).paddingStart === 8)).toBe(true);

    fireEvent.press(screen.getByText('Pick a place'));
    expect(flat(closest(screen.getByText('Europe / Paris'), 'paddingStart')).paddingStart).toBe(21);
  });

  it('reads theme.components.Cascader.styles under the instance styles', () => {
    render(
      <ThemeScope theme={{ components: { Cascader: { styles: { frame: { borderWidth: 4, borderStyle: 'dashed' } } } } }}>
        <Cascader placeholder="Pick a place" data={data} styles={{ frame: { borderWidth: 6 } }} />
      </ThemeScope>
    );
    expect(flat(frame()).borderStyle).toBe('dashed');
    expect(flat(frame()).borderWidth).toBe(6);
  });

  it('calls the function form with the theme and the props', () => {
    const styles = (_theme: unknown, props: CascaderProps) => ({ frame: { borderWidth: props.required ? 3 : 1 } });
    render(<Cascader required placeholder="Pick a place" data={data} styles={styles} />);
    expect(flat(frame()).borderWidth).toBe(3);
  });

  it('grays out when disabled unless the theme sets states.disabledOpacity', () => {
    const plain = render(<Cascader testID="cascader" label="Location" placeholder="Pick a place" data={data} disabled />);
    expect(flat(frame()).backgroundColor).toBe(DEFAULT_THEME.backgrounds.disabled);
    expect(flat(screen.getByTestId('cascader')).opacity).toBeUndefined();
    plain.unmount();

    const faded = render(
      <ThemeScope theme={FADE}>
        <Cascader testID="cascader" label="Location" placeholder="Pick a place" data={data} disabled />
      </ThemeScope>
    );
    expect(flat(frame()).backgroundColor).toBe(DEFAULT_THEME.backgrounds.surface);
    expect(flat(screen.getByText('Location')).color).toBe(DEFAULT_THEME.text.primary);
    expect(flat(screen.getByTestId('cascader')).opacity).toBe(0.4);
    expect(dims(faded.toJSON())).toEqual([0.4]);
  });
});
