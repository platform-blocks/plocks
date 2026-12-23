import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { render, screen } from '@testing-library/react-native';

import { DEFAULT_THEME } from '../../../core/theme/defaultTheme';
import { ThemeScope } from '../../../core/theme/ThemeProvider';
import { OverlayProvider } from '../../../core/providers/OverlayProvider';
import { ColorInput } from '../ColorInput';
import type { ColorInputProps } from '../types';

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

const renderInput = (props: Partial<ColorInputProps> = {}, theme?: Record<string, unknown>) =>
  render(
    <OverlayProvider>
      <ThemeScope theme={theme ?? {}}>
        <ColorInput testID="color" label="Brand" {...props} />
      </ThemeScope>
    </OverlayProvider>
  );
const input = () => screen.getByTestId('color-input');
const frame = () => closest(input().parent, 'borderColor');

describe('ColorInput styles API', () => {
  it('applies instance styles to each part, explicit style props winning', () => {
    renderInput({
      description: 'Hex',
      error: 'Required',
      defaultValue: '#FF0000',
      startSection: <Text testID="start">s</Text>,
      endSection: <Text testID="end">e</Text>,
      style: { marginTop: 9 },
      inputStyle: { borderWidth: 9 },
      previewStyle: { borderWidth: 8 },
      styles: {
        root: { marginTop: 1, marginBottom: 2 },
        label: { letterSpacing: 2 },
        description: { letterSpacing: 3 },
        error: { letterSpacing: 4 },
        frame: { borderWidth: 5, borderStyle: 'dashed' },
        input: { letterSpacing: 6 },
        startSection: { paddingEnd: 7 },
        endSection: { paddingStart: 8 },
        preview: { borderWidth: 3, borderStyle: 'dotted' },
      },
    });
    const root = flat(screen.getByTestId('color'));
    expect(root.marginTop).toBe(9);
    expect(root.marginBottom).toBe(2);
    expect(flat(screen.getByText('Brand')).letterSpacing).toBe(2);
    expect(flat(screen.getByText('Hex')).letterSpacing).toBe(3);
    expect(flat(screen.getByText('Required')).letterSpacing).toBe(4);
    expect(flat(frame()).borderStyle).toBe('dashed');
    expect(flat(frame()).borderWidth).toBe(9);
    expect(flat(input()).letterSpacing).toBe(6);
    expect(flat(closest(screen.getByTestId('start'), 'paddingEnd')).paddingEnd).toBe(7);
    expect(flat(closest(screen.getByTestId('end'), 'paddingStart')).paddingStart).toBe(8);
    expect(flat(screen.getByTestId('color-preview', { includeHiddenElements: true })).borderStyle).toBe('dotted');
    expect(flat(screen.getByTestId('color-preview', { includeHiddenElements: true })).borderWidth).toBe(8);
  });

  it('reads theme.components.ColorInput.styles under the instance styles', () => {
    renderInput(
      { styles: { frame: { borderWidth: 6 } } },
      { components: { ColorInput: { styles: { frame: { borderWidth: 4, borderStyle: 'dashed' } } } } }
    );
    expect(flat(frame()).borderStyle).toBe('dashed');
    expect(flat(frame()).borderWidth).toBe(6);
  });

  it('calls the function form with the theme and the props', () => {
    const styles = (_theme: unknown, props: ColorInputProps) => ({ frame: { borderWidth: props.required ? 3 : 1 } });
    renderInput({ required: true, styles });
    expect(flat(frame()).borderWidth).toBe(3);
  });

  it('grays out when disabled unless the theme sets states.disabledOpacity', () => {
    const plain = renderInput({ disabled: true, defaultValue: '#FF0000' });
    expect(flat(frame()).backgroundColor).toBe(DEFAULT_THEME.backgrounds.disabled);
    expect(flat(input()).color).toBe(DEFAULT_THEME.text.disabled);
    expect(flat(screen.getByTestId('color')).opacity).toBeUndefined();
    plain.unmount();

    const faded = renderInput({ disabled: true, defaultValue: '#FF0000' }, FADE);
    expect(flat(frame()).backgroundColor).toBe(DEFAULT_THEME.backgrounds.surface);
    expect(flat(input()).color).toBe(DEFAULT_THEME.text.primary);
    expect(flat(screen.getByText('Brand')).color).toBe(DEFAULT_THEME.text.primary);
    expect(flat(screen.getByTestId('color')).opacity).toBe(0.4);
    expect(dims(faded.toJSON())).toEqual([0.4]);
  });
});
