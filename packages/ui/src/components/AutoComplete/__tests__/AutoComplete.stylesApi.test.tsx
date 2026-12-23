import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { render, screen } from '@testing-library/react-native';

import { DEFAULT_THEME } from '../../../core/theme/defaultTheme';
import { ThemeScope } from '../../../core/theme/ThemeProvider';
import { OverlayProvider } from '../../../core/providers/OverlayProvider';
import { AutoComplete } from '../AutoComplete';
import type { AutoCompleteProps } from '../types';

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

const data = ['Apple', 'Banana'].map((label) => ({ label, value: label.toLowerCase() }));

const renderField = (props: Partial<AutoCompleteProps> = {}, theme?: Record<string, unknown>) =>
  render(
    <OverlayProvider>
      <ThemeScope theme={theme ?? {}}>
        <AutoComplete label="Fruit" data={data} useModal={false} testID="ac" {...props} />
      </ThemeScope>
    </OverlayProvider>
  );
const input = () => screen.getByTestId('ac');
const frame = () => closest(input().parent, 'borderColor');
/** The chip of a selected value: its nearest bordered ancestor. */
const pill = (label: string) => closest(screen.getByText(label), 'borderWidth');

describe('AutoComplete styles API', () => {
  it('applies instance styles to each part, `style` winning over styles.root', () => {
    renderField({
      description: 'Pick one',
      error: 'Required',
      startSection: <Text testID="start">s</Text>,
      endSection: <Text testID="end">e</Text>,
      style: { marginTop: 9 },
      styles: {
        root: { marginTop: 1, marginBottom: 2 },
        label: { letterSpacing: 2 },
        description: { letterSpacing: 3 },
        error: { letterSpacing: 4 },
        frame: { borderWidth: 5 },
        input: { letterSpacing: 6 },
        startSection: { paddingEnd: 7 },
        endSection: { paddingStart: 8 },
      },
    });
    const root = flat(screen.getByTestId('ac-root'));
    expect(root.marginTop).toBe(9);
    expect(root.marginBottom).toBe(2);
    expect(flat(screen.getByText('Fruit')).letterSpacing).toBe(2);
    expect(flat(screen.getByText('Pick one')).letterSpacing).toBe(3);
    expect(flat(screen.getByText('Required')).letterSpacing).toBe(4);
    expect(flat(frame()).borderWidth).toBe(5);
    expect(flat(input()).letterSpacing).toBe(6);
    expect(flat(closest(screen.getByTestId('start'), 'paddingEnd')).paddingEnd).toBe(7);
    expect(flat(closest(screen.getByTestId('end'), 'paddingStart')).paddingStart).toBe(8);
  });

  it('styles the selected-value chips, selectedValueChipProps.style winning', () => {
    renderField({
      multiSelect: true,
      selectedValues: data,
      selectedValueChipProps: { style: { borderWidth: 9 } },
      styles: { pill: { borderWidth: 3, borderStyle: 'dashed' } },
    });
    expect(flat(pill('Apple')).borderStyle).toBe('dashed');
    expect(flat(pill('Banana')).borderWidth).toBe(9);
  });

  it('reads theme.components.AutoComplete.styles under the instance styles', () => {
    renderField(
      { styles: { frame: { borderWidth: 6 } } },
      { components: { AutoComplete: { styles: { frame: { borderWidth: 4, borderStyle: 'dashed' } } } } }
    );
    expect(flat(frame()).borderStyle).toBe('dashed');
    expect(flat(frame()).borderWidth).toBe(6);
  });

  it('calls the function form with the theme and the props', () => {
    const styles = (_theme: unknown, props: AutoCompleteProps) => ({ frame: { borderWidth: props.required ? 3 : 1 } });
    renderField({ required: true, styles });
    expect(flat(frame()).borderWidth).toBe(3);
  });

  it('grays out when disabled unless the theme sets states.disabledOpacity', () => {
    const plain = renderField({ disabled: true, multiSelect: true, selectedValues: data });
    expect(flat(frame()).backgroundColor).toBe(DEFAULT_THEME.backgrounds.disabled);
    expect(flat(pill('Apple')).opacity).toBe(0.5);
    expect(flat(screen.getByTestId('ac-root')).opacity).toBeUndefined();
    plain.unmount();

    const faded = renderField({ disabled: true, multiSelect: true, selectedValues: data }, FADE);
    expect(flat(frame()).backgroundColor).toBe(DEFAULT_THEME.backgrounds.surface);
    expect(flat(screen.getByText('Fruit')).color).toBe(DEFAULT_THEME.text.primary);
    expect(flat(pill('Apple')).opacity).toBe(1);
    expect(flat(pill('Banana')).opacity).toBe(1);
    expect(flat(screen.getByTestId('ac-root')).opacity).toBe(0.4);
    // The fade is applied once: no second node carries it.
    expect(dims(faded.toJSON()).filter((value) => value === 0.4)).toEqual([0.4]);
  });

  it('leaves a chip disabled on its own to fade itself', () => {
    renderField({ multiSelect: true, selectedValues: data, selectedValueChipProps: { disabled: true } }, FADE);
    expect(flat(pill('Apple')).opacity).toBe(0.4);
  });
});
