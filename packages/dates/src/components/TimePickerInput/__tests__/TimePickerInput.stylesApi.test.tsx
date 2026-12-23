import React from 'react';
import { StyleSheet, TextInput } from 'react-native';
import { render, screen } from '@testing-library/react-native';

import { DEFAULT_THEME, PlocksProvider } from '@plocks/ui';
import { TimePickerInput } from '../TimePickerInput';
import type { TimePickerInputProps } from '../types';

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

const input = () => screen.UNSAFE_getByType(TextInput);
const frame = () => closest(input().parent, 'borderColor');
const icon = () => screen.getByTestId('icon', { includeHiddenElements: true });
const at = { hours: 9, minutes: 30 };

describe('TimePickerInput styles API', () => {
  it('applies instance styles to the parts of the typed field', () => {
    render(
      <TimePickerInput
        testID="time"
        label="Start"
        description="Local time"
        error="Required"
        styles={{
          root: { marginBottom: 2 },
          label: { letterSpacing: 2 },
          description: { letterSpacing: 3 },
          error: { letterSpacing: 4 },
          frame: { borderWidth: 5 },
          input: { letterSpacing: 6 },
          endSection: { paddingStart: 8 },
        }}
      />
    );
    expect(flat(screen.getByText('Start')).letterSpacing).toBe(2);
    expect(flat(screen.getByText('Local time')).letterSpacing).toBe(3);
    expect(flat(screen.getByText('Required')).letterSpacing).toBe(4);
    expect(flat(frame()).borderWidth).toBe(5);
    expect(flat(input()).letterSpacing).toBe(6);
    expect(flat(closest(screen.getByLabelText('Choose time'), 'paddingStart')).paddingStart).toBe(8);
    expect(flat(closest(frame(), 'marginBottom')).marginBottom).toBe(2);
  });

  it('applies them to the button field (allowInput={false})', () => {
    render(
      <TimePickerInput
        testID="time"
        allowInput={false}
        defaultValue={at}
        style={{ marginTop: 9 }}
        styles={{ root: { marginTop: 1, marginBottom: 2 }, frame: { borderWidth: 5 }, input: { letterSpacing: 6 }, endSection: { paddingStart: 8 } }}
      />
    );
    expect(flat(screen.getByTestId('time')).marginTop).toBe(9);
    expect(flat(screen.getByTestId('time')).marginBottom).toBe(2);
    expect(flat(screen.getByTestId('time-trigger')).borderWidth).toBe(5);
    expect(flat(screen.getByText('09:30')).letterSpacing).toBe(6);
    expect(flat(closest(icon(), 'paddingStart')).paddingStart).toBe(8);
  });

  it('reads theme.components.TimePickerInput.styles under the instance styles', () => {
    themed(
      { components: { TimePickerInput: { styles: { frame: { borderWidth: 4, borderStyle: 'dashed' } } } } },
      <TimePickerInput styles={{ frame: { borderWidth: 6 } }} />
    );
    expect(flat(frame()).borderStyle).toBe('dashed');
    expect(flat(frame()).borderWidth).toBe(6);
  });

  it('calls the function form with the theme and the props', () => {
    const styles = (_theme: unknown, props: TimePickerInputProps) => ({ frame: { borderWidth: props.format === 12 ? 3 : 1 } });
    render(<TimePickerInput format={12} styles={styles} />);
    expect(flat(frame()).borderWidth).toBe(3);
  });

  it.each([true, false])('grays out when disabled unless the theme sets states.disabledOpacity (allowInput=%s)', (allowInput) => {
    const field = () => (allowInput ? closest(frame(), 'width') : screen.getByTestId('time'));
    const box = () => (allowInput ? frame() : screen.getByTestId('time-trigger'));
    const plain = render(<TimePickerInput testID="time" allowInput={allowInput} defaultValue={at} disabled />);
    expect(flat(box()).backgroundColor).toBe(DEFAULT_THEME.backgrounds.disabled);
    expect(flat(icon()).borderColor).toBe(DEFAULT_THEME.text.disabled);
    plain.unmount();

    themed(FADE, <TimePickerInput testID="time" allowInput={allowInput} defaultValue={at} disabled />);
    expect(flat(box()).backgroundColor).toBe(DEFAULT_THEME.backgrounds.surface);
    expect(flat(screen.getByText('Time')).color).toBe(DEFAULT_THEME.text.primary);
    expect(flat(icon()).borderColor).toBe(DEFAULT_THEME.text.muted);
    expect(dims(field())).toEqual([0.4]);
  });
});
