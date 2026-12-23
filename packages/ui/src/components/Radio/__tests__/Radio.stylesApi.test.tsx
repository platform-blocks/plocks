import React from 'react';
import { StyleSheet } from 'react-native';
import { configure, render, screen } from '@testing-library/react-native';

import { DEFAULT_THEME } from '../../../core/theme/defaultTheme';
import { ThemeScope } from '../../../core/theme/ThemeProvider';
import { Radio, RadioGroup, getRadioSize } from '../Radio';
import type { RadioProps } from '../types';

configure({ defaultIncludeHiddenElements: true });

const flat = (node: any) => (StyleSheet.flatten(node?.props?.style) || {}) as Record<string, unknown>;
/** The host node with `testID` in a rendered JSON tree. */
const findHost = (node: any, testID: string): any => {
  if (!node || typeof node !== 'object') return null;
  if (Array.isArray(node)) return node.map((child) => findHost(child, testID)).find(Boolean) ?? null;
  if (node.props?.testID === testID) return node;
  return findHost(node.children ?? [], testID);
};
/** The circle is the control's only child; its first child is the track. */
const circle = (testID = 'radio') => findHost(screen.toJSON(), testID).children[0];
const noop = () => {};

describe('Radio styles API', () => {
  it('applies instance styles to each part, `style` winning over styles.root', () => {
    const { toJSON } = render(
      <Radio
        testID="radio"
        value="a"
        label="Alpha"
        description="First"
        error="Required"
        onChange={noop}
        style={{ marginTop: 9 }}
        styles={{
          root: { marginTop: 1, marginBottom: 2 },
          control: { marginStart: 3 },
          indicator: { marginEnd: 4 },
          label: { letterSpacing: 5 },
          description: { letterSpacing: 6 },
          error: { letterSpacing: 7 },
        }}
      />
    );
    const root = flat(toJSON());
    expect(root.marginTop).toBe(9);
    expect(root.marginBottom).toBe(2);
    expect(flat(screen.getByTestId('radio')).marginStart).toBe(3);
    expect(flat(circle()).marginEnd).toBe(4);
    expect(flat(circle()).width).toBe(getRadioSize(DEFAULT_THEME, 'md'));
    expect(flat(screen.getByText('Alpha')).letterSpacing).toBe(5);
    expect(flat(screen.getByText('First')).letterSpacing).toBe(6);
    expect(flat(screen.getByText('Required')).letterSpacing).toBe(7);
  });

  it('reads theme.components.Radio.styles, also for the radios of a RadioGroup', () => {
    render(
      <ThemeScope theme={{ components: { Radio: { styles: { indicator: { marginEnd: 4 }, label: { letterSpacing: 1 } } } } }}>
        <Radio testID="radio" value="a" label="Alpha" onChange={noop} styles={{ label: { letterSpacing: 5 } }} />
        <RadioGroup testID="group" options={[{ label: 'Beta', value: 'b' }]} />
      </ThemeScope>
    );
    expect(flat(circle()).marginEnd).toBe(4);
    expect(flat(screen.getByText('Alpha')).letterSpacing).toBe(5);
    expect(flat(circle('group-option-0')).marginEnd).toBe(4);
    expect(flat(screen.getByText('Beta')).letterSpacing).toBe(1);
  });

  it('calls the function form with the theme and the props', () => {
    const styles = (_theme: unknown, props: RadioProps) => ({ label: { letterSpacing: props.checked ? 2 : 0 } });
    render(<Radio value="a" label="Alpha" checked onChange={noop} styles={styles} />);
    expect(flat(screen.getByText('Alpha')).letterSpacing).toBe(2);
  });

  it('grays out when disabled unless the theme sets states.disabledOpacity', () => {
    const plain = render(<Radio testID="radio" value="a" label="Alpha" checked disabled onChange={noop} />);
    expect(flat(circle()).opacity).toBe(0.6);
    expect(flat(plain.toJSON()).opacity).toBeUndefined();
    plain.unmount();

    const faded = render(
      <ThemeScope theme={{ states: { disabledOpacity: 0.4 } }}>
        <Radio testID="radio" value="a" label="Alpha" checked disabled onChange={noop} />
        <Radio testID="on" value="b" label="Beta" checked onChange={noop} />
      </ThemeScope>
    );
    expect(flat(circle()).opacity).toBe(1);
    expect(flat(circle().children[0]).backgroundColor).toBe(flat(circle('on').children[0]).backgroundColor);
    expect(flat(screen.getByText('Alpha')).color).toBe(flat(screen.getByText('Beta')).color);
    expect(flat((faded.toJSON() as any[])[0]).opacity).toBe(0.4);
  });

  it('fades a disabled RadioGroup once, at its root', () => {
    render(
      <ThemeScope theme={{ states: { disabledOpacity: 0.4 } }}>
        <RadioGroup testID="group" label="Plan" disabled options={[{ label: 'Beta', value: 'b' }]} />
      </ThemeScope>
    );
    const group = findHost(screen.toJSON(), 'group');
    expect(flat(group).opacity).toBe(0.4);
    const opacities: unknown[] = [];
    const walk = (node: any) => {
      if (!node || typeof node !== 'object') return;
      if (node !== group && flat(node).opacity !== undefined) opacities.push(flat(node).opacity);
      (node.children ?? []).forEach(walk);
    };
    walk(group);
    expect(opacities.every((value) => value === 1)).toBe(true);
  });
});
