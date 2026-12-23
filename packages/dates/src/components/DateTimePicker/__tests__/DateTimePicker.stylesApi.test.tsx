import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { render, screen } from '@testing-library/react-native';

import { DEFAULT_THEME, PlocksProvider } from '@plocks/ui';
import { DateTimePicker } from '../DateTimePicker';
import type { DateTimePickerProps } from '../types';

jest.mock('@plocks/ui', () => {
  const { View } = require('react-native');
  return { ...jest.requireActual('@plocks/ui'), Icon: (props: { color?: string }) => <View testID="icon" style={{ borderColor: props.color }} /> };
});

const flat = (node: any) =>
  (StyleSheet.flatten(typeof node?.props?.style === 'function' ? node.props.style({ pressed: false }) : node?.props?.style) ||
    {}) as Record<string, any>;
/** The nearest ancestor (or the node itself) whose flattened style has `key`. */
const closest = (node: any, key: string) => {
  let current = node;
  while (current && flat(current)[key] === undefined) current = current.parent;
  return current;
};
/** Opacities below 1 on the node and its host descendants. */
const dims = (node: any): number[] => {
  const own = typeof node.type === 'string' ? [flat(node).opacity] : [];
  return [...own, ...(node.children ?? []).flatMap((child: any) => (typeof child === 'string' ? [] : dims(child)))].filter(
    (value) => typeof value === 'number' && value < 1
  );
};
const FADE = { states: { disabledOpacity: 0.4 } };
const themed = (theme: Record<string, unknown>, ui: React.ReactElement) => render(<PlocksProvider theme={theme}>{ui}</PlocksProvider>);

const frame = () => screen.getByTestId('field-trigger');

describe('DateTimePicker styles API', () => {
  it('applies instance styles to each part, `style` winning over styles.root', () => {
    render(
      <DateTimePicker
        testID="field"
        label="When"
        description="Pick one"
        error="Required"
        placeholder="Choose"
        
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
    const root = flat(screen.getByTestId('field'));
    expect(root.marginTop).toBe(9);
    expect(root.marginBottom).toBe(2);
    expect(flat(screen.getByText('When')).letterSpacing).toBe(2);
    expect(flat(screen.getByText('Pick one')).letterSpacing).toBe(3);
    expect(flat(screen.getByText('Required')).letterSpacing).toBe(4);
    expect(flat(frame()).borderWidth).toBe(5);
    expect(flat(screen.getByText('Choose')).letterSpacing).toBe(6);
    expect(flat(closest(screen.getByTestId('start'), 'paddingEnd')).paddingEnd).toBe(7);
    expect(flat(closest(screen.getByTestId('icon', { includeHiddenElements: true }), 'paddingStart')).paddingStart).toBe(8);
  });

  it('styles the value text through styles.input', () => {
    render(<DateTimePicker testID="field"  defaultValue={new Date(2026, 2, 3, 9, 30)} styles={{ input: { letterSpacing: 6 } }} />);
    expect(flat(screen.getByText('Mar 3, 2026 09:30')).letterSpacing).toBe(6);
  });

  it('reads theme.components.DateTimePicker.styles under the instance styles', () => {
    themed(
      { components: { DateTimePicker: { styles: { frame: { borderWidth: 4, borderStyle: 'dashed' } } } } },
      <DateTimePicker testID="field"  styles={{ frame: { borderWidth: 6 } }} />
    );
    expect(flat(frame()).borderStyle).toBe('dashed');
    expect(flat(frame()).borderWidth).toBe(6);
  });

  it('calls the function form with the theme and the props', () => {
    const styles = (_theme: unknown, props: DateTimePickerProps) => ({ frame: { borderWidth: props.required ? 3 : 1 } });
    render(<DateTimePicker testID="field"  required styles={styles} />);
    expect(flat(frame()).borderWidth).toBe(3);
  });

  it('grays out when disabled unless the theme sets states.disabledOpacity', () => {
    const plain = render(<DateTimePicker testID="field" label="When"  defaultValue={new Date(2026, 2, 3, 9, 30)} disabled />);
    expect(flat(frame()).backgroundColor).toBe(DEFAULT_THEME.backgrounds.disabled);
    expect(flat(screen.getByText('Mar 3, 2026 09:30')).color).toBe(DEFAULT_THEME.text.disabled);
    expect(flat(screen.getByTestId('icon', { includeHiddenElements: true })).borderColor).toBe(DEFAULT_THEME.text.disabled);
    expect(flat(screen.getByTestId('field')).opacity).toBeUndefined();
    plain.unmount();

    themed(FADE, <DateTimePicker testID="field" label="When"  defaultValue={new Date(2026, 2, 3, 9, 30)} disabled />);
    expect(flat(frame()).backgroundColor).toBe(DEFAULT_THEME.backgrounds.surface);
    expect(flat(screen.getByText('Mar 3, 2026 09:30')).color).toBe(DEFAULT_THEME.text.primary);
    expect(flat(screen.getByText('When')).color).toBe(DEFAULT_THEME.text.primary);
    expect(flat(screen.getByTestId('icon', { includeHiddenElements: true })).borderColor).toBe(DEFAULT_THEME.text.muted);
    expect(dims(screen.getByTestId('field'))).toEqual([0.4]);
  });
});
