import React from 'react';
import { StyleSheet } from 'react-native';
import { render, screen } from '@testing-library/react-native';

import { DEFAULT_THEME } from '../../../core/theme/defaultTheme';
import { ThemeScope } from '../../../core/theme/ThemeProvider';
import { SegmentedControl } from '../SegmentedControl';
import type { SegmentedControlProps } from '../types';

const data = [
  { label: 'One', value: 'one', testID: 'item-one' },
  { label: 'Two', value: 'two', testID: 'item-two' },
];

const flat = (node: any) => (StyleSheet.flatten(node?.props?.style) || {}) as Record<string, unknown>;
const findHost = (node: any, testID: string): any => {
  if (!node || typeof node !== 'object') return null;
  if (Array.isArray(node)) return node.map((child) => findHost(child, testID)).find(Boolean) ?? null;
  if (node.props?.testID === testID) return node;
  return findHost(node.children ?? [], testID);
};
/** The indicator is the track's first child. */
const indicator = (testID = 'seg') => findHost(screen.toJSON(), testID).children[0];
/** The visible copy of a segment's label (the first match is the invisible width reserve). */
const visibleLabel = (text: string) => screen.getAllByText(text).find((node) => flat(node).opacity !== 0)!;

describe('SegmentedControl styles API', () => {
  it('applies instance styles to each part, style props winning over them', () => {
    render(
      <SegmentedControl
        testID="seg"
        data={data}
        label="View"
        description="Pick one"
        style={{ borderWidth: 9 }}
        itemStyle={{ paddingVertical: 11 }}
        styles={{
          root: { borderWidth: 3, borderStyle: 'dashed' },
          indicator: { borderStyle: 'dotted' },
          item: { paddingVertical: 1, marginTop: 2 },
          itemLabel: { letterSpacing: 4 },
          label: { letterSpacing: 5 },
          description: { letterSpacing: 6 },
        }}
      />
    );
    const root = flat(screen.getByTestId('seg'));
    expect(root.borderWidth).toBe(9);
    expect(root.borderStyle).toBe('dashed');
    expect(flat(indicator()).borderStyle).toBe('dotted');
    const item = flat(screen.getByTestId('item-two'));
    expect(item.paddingVertical).toBe(11);
    expect(item.marginTop).toBe(2);
    expect(flat(visibleLabel('Two')).letterSpacing).toBe(4);
    expect(flat(screen.getByText('View')).letterSpacing).toBe(5);
    expect(flat(screen.getByText('Pick one')).letterSpacing).toBe(6);
  });

  it('reads theme.components.SegmentedControl.styles under the instance styles', () => {
    render(
      <ThemeScope
        theme={{ components: { SegmentedControl: { styles: { root: { borderStyle: 'dotted' }, item: { marginTop: 1 } } } } }}
      >
        <SegmentedControl testID="seg" data={data} styles={{ item: { marginTop: 5 } }} />
      </ThemeScope>
    );
    expect(flat(screen.getByTestId('seg')).borderStyle).toBe('dotted');
    expect(flat(screen.getByTestId('item-one')).marginTop).toBe(5);
  });

  it('calls the function form with the theme and the props', () => {
    const styles = (_theme: unknown, props: SegmentedControlProps) => ({
      item: { marginTop: props.orientation === 'vertical' ? 3 : 0 },
    });
    render(<SegmentedControl testID="seg" data={data} orientation="vertical" styles={styles} />);
    expect(flat(screen.getByTestId('item-one')).marginTop).toBe(3);
  });

  it('grays out when disabled unless the theme sets states.disabledOpacity', () => {
    const plain = render(<SegmentedControl testID="seg" data={data} defaultValue="one" disabled />);
    expect(flat(screen.getByTestId('seg')).opacity).toBe(0.6);
    expect(flat(visibleLabel('Two')).color).toBe(DEFAULT_THEME.text.disabled);
    plain.unmount();

    render(
      <ThemeScope theme={{ states: { disabledOpacity: 0.4 } }}>
        <SegmentedControl testID="seg" data={data} defaultValue="one" disabled />
        <SegmentedControl
          testID="partial"
          data={[
            { label: 'Three', value: 'three' },
            { label: 'Four', value: 'four', disabled: true, testID: 'item-four' },
          ]}
          defaultValue="three"
        />
      </ThemeScope>
    );
    expect(flat(screen.getByTestId('seg')).opacity).toBe(0.4);
    expect(flat(visibleLabel('Two')).color).toBe(DEFAULT_THEME.text.secondary);
    expect(flat(screen.getByTestId('item-two')).opacity).toBeUndefined();
    expect(flat(screen.getByTestId('partial')).opacity).toBe(1);
    expect(flat(screen.getByTestId('item-four')).opacity).toBe(0.4);
    expect(flat(visibleLabel('Four')).color).toBe(DEFAULT_THEME.text.secondary);
  });
});
