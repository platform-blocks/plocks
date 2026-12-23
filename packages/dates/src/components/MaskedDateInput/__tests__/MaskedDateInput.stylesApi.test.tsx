import React from 'react';
import { StyleSheet } from 'react-native';
import { render, screen } from '@testing-library/react-native';

import { DEFAULT_THEME, PlocksProvider } from '@plocks/ui';
import { MaskedDateInput, type MaskedDateInputProps } from '..';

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

const segment = (name: string) => screen.getByLabelText(name);
const frame = () => closest(segment('Year').parent, 'borderColor');

describe('MaskedDateInput styles API', () => {
  it('applies instance styles to each part, `style` winning over styles.root', () => {
    render(
      <MaskedDateInput
        testID="date"
        label="Due"
        description="Deadline"
        error="Required"
        style={{ marginTop: 9 }}
        styles={{
          root: { marginTop: 1, marginBottom: 2 },
          label: { letterSpacing: 2 },
          description: { letterSpacing: 3 },
          error: { letterSpacing: 4 },
          frame: { borderWidth: 5 },
          input: { letterSpacing: 6 },
          separator: { letterSpacing: 7 },
        }}
      />
    );
    const root = flat(screen.getByTestId('date'));
    expect(root.marginTop).toBe(9);
    expect(root.marginBottom).toBe(2);
    expect(flat(screen.getByText('Due')).letterSpacing).toBe(2);
    expect(flat(screen.getByText('Deadline')).letterSpacing).toBe(3);
    expect(flat(screen.getByText('Required')).letterSpacing).toBe(4);
    expect(flat(frame()).borderWidth).toBe(5);
    expect(flat(segment('Month')).letterSpacing).toBe(6);
    expect(flat(segment('Year')).letterSpacing).toBe(6);
    screen.getAllByText('/').forEach((node) => expect(flat(node).letterSpacing).toBe(7));
  });

  it('reads theme.components.MaskedDateInput.styles under the instance styles', () => {
    themed(
      { components: { MaskedDateInput: { styles: { frame: { borderWidth: 4, borderStyle: 'dashed' } } } } },
      <MaskedDateInput styles={{ frame: { borderWidth: 6 } }} />
    );
    expect(flat(frame()).borderStyle).toBe('dashed');
    expect(flat(frame()).borderWidth).toBe(6);
  });

  it('calls the function form with the theme and the props', () => {
    const styles = (_theme: unknown, props: MaskedDateInputProps) => ({ frame: { borderWidth: props.withTime ? 3 : 1 } });
    render(<MaskedDateInput withTime styles={styles} />);
    expect(flat(frame()).borderWidth).toBe(3);
  });

  it('fades once when disabled under states.disabledOpacity', () => {
    const plain = render(<MaskedDateInput testID="date" label="Due" disabled />);
    expect(flat(screen.getByText('Due')).color).toBe(DEFAULT_THEME.text.disabled);
    // Only the disabled calendar button dims itself.
    expect(dims(screen.getByTestId('date'))).toHaveLength(1);
    expect(flat(screen.getByTestId('date')).opacity).toBeUndefined();
    plain.unmount();

    themed(FADE, <MaskedDateInput testID="date" label="Due" disabled />);
    expect(flat(screen.getByText('Due')).color).toBe(DEFAULT_THEME.text.primary);
    expect(flat(screen.getByTestId('date')).opacity).toBe(0.4);
    expect(dims(screen.getByTestId('date'))).toEqual([0.4]);
  });

  it('leaves the calendar button of a read-only field to dim itself', () => {
    themed(FADE, <MaskedDateInput testID="date" label="Due" readOnly />);
    expect(flat(screen.getByTestId('date')).opacity).toBeUndefined();
    expect(dims(screen.getByTestId('date'))).toEqual([0.4]);
  });
});
