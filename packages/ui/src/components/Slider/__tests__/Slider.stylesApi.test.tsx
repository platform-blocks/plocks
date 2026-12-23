import React from 'react';
import { StyleSheet } from 'react-native';
import { render, screen } from '@testing-library/react-native';

import { ThemeScope } from '../../../core/theme/ThemeProvider';
import { RangeSlider, Slider } from '../Slider';
import type { SliderProps } from '../types';

const flat = (node: any) => (StyleSheet.flatten(node?.props?.style) || {}) as Record<string, unknown>;
/** The host node with `testID` in a rendered JSON tree. */
const findHost = (node: any, testID: string): any => {
  if (!node || typeof node !== 'object') return null;
  if (Array.isArray(node)) return node.map((child) => findHost(child, testID)).find(Boolean) ?? null;
  if (node.props?.testID === testID) return node;
  return findHost(node.children ?? [], testID);
};
/** Every flattened style under a node. */
const allStyles = (node: any): Record<string, unknown>[] =>
  !node || typeof node !== 'object'
    ? []
    : Array.isArray(node)
      ? node.flatMap(allStyles)
      : [flat(node), ...(node.children ?? []).flatMap(allStyles)];
const withMarker = (marker: number) => allStyles(screen.toJSON()).filter((style) => style.zIndex === marker);

describe('Slider styles API', () => {
  it('applies instance styles to each part, style props winning over them', () => {
    const { toJSON } = render(
      <Slider
        testID="s"
        label="Volume"
        description="Output"
        error="Too loud"
        defaultValue={50}
        valueLabelAlwaysOn
        showTicks
        ticks={[{ value: 0, label: 'Low' }, { value: 100, label: 'High' }]}
        style={{ marginTop: 9 }}
        thumbStyle={{ borderWidth: 7 }}
        styles={{
          root: { marginTop: 1, marginBottom: 2 },
          label: { letterSpacing: 2 },
          description: { letterSpacing: 3 },
          error: { letterSpacing: 4 },
          track: { zIndex: 41 },
          activeTrack: { zIndex: 42 },
          thumb: { borderWidth: 5, borderStyle: 'dashed' },
          tick: { zIndex: 43 },
          activeTick: { zIndex: 44 },
          tickLabel: { letterSpacing: 6 },
          valueLabel: { zIndex: 45 },
        }}
      />
    );
    const root = flat(toJSON());
    expect(root.marginTop).toBe(9);
    expect(root.marginBottom).toBe(2);
    expect(flat(screen.getByText('Volume')).letterSpacing).toBe(2);
    expect(flat(screen.getByText('Output')).letterSpacing).toBe(3);
    expect(flat(screen.getByText('Too loud')).letterSpacing).toBe(4);
    expect(withMarker(41)).toHaveLength(1);
    expect(withMarker(42)).toHaveLength(1);
    const thumb = flat(screen.getByTestId('s-thumb'));
    expect(thumb.borderWidth).toBe(7);
    expect(thumb.borderStyle).toBe('dashed');
    expect(withMarker(43).length + withMarker(44).length).toBe(2);
    expect(withMarker(44)).toHaveLength(1);
    expect(flat(screen.getByText('High')).letterSpacing).toBe(6);
    expect(withMarker(45)).toHaveLength(1);
  });

  it('reads theme.components.Slider.styles under the instance styles', () => {
    render(
      <ThemeScope theme={{ components: { Slider: { styles: { thumb: { borderWidth: 4, borderStyle: 'dotted' } } } } }}>
        <Slider testID="s" label="Volume" defaultValue={50} styles={{ thumb: { borderWidth: 6 } }} />
      </ThemeScope>
    );
    const thumb = flat(screen.getByTestId('s-thumb'));
    expect(thumb.borderStyle).toBe('dotted');
    expect(thumb.borderWidth).toBe(6);
  });

  it('calls the function form with the theme and the props', () => {
    const styles = (_theme: unknown, props: SliderProps) => ({ thumb: { borderWidth: props.max === 10 ? 3 : 1 } });
    render(<Slider testID="s" label="Volume" max={10} styles={styles} />);
    expect(flat(screen.getByTestId('s-thumb')).borderWidth).toBe(3);
  });

  it('styles both thumbs of a RangeSlider, from theme.components.RangeSlider.styles too', () => {
    render(
      <ThemeScope theme={{ components: { RangeSlider: { styles: { track: { zIndex: 41 } } } } }}>
        <RangeSlider testID="r" label="Price" defaultValue={[20, 80]} styles={{ thumb: { borderStyle: 'dashed' } }} />
      </ThemeScope>
    );
    expect(flat(screen.getByTestId('r-thumb-min')).borderStyle).toBe('dashed');
    expect(flat(screen.getByTestId('r-thumb-max')).borderStyle).toBe('dashed');
    expect(withMarker(41)).toHaveLength(1);
  });

  it('fades a disabled slider at its root only when the theme sets states.disabledOpacity', () => {
    const plain = render(<Slider testID="s" label="Volume" defaultValue={50} variant="outline" disabled />);
    expect(flat(plain.toJSON()).opacity).toBeUndefined();
    const grayBorder = flat(screen.getByTestId('s-thumb')).borderColor;
    plain.unmount();

    const faded = render(
      <ThemeScope theme={{ states: { disabledOpacity: 0.4 } }}>
        <Slider testID="s" label="Volume" defaultValue={50} variant="outline" disabled />
        <Slider testID="on" label="Balance" defaultValue={50} variant="outline" />
      </ThemeScope>
    );
    expect(flat((faded.toJSON() as any[])[0]).opacity).toBe(0.4);
    const thumb = flat(screen.getByTestId('s-thumb'));
    expect(thumb.borderColor).toBe(flat(screen.getByTestId('on-thumb')).borderColor);
    expect(thumb.borderColor).not.toBe(grayBorder);
    expect(flat(screen.getByText('Volume')).color).toBe(flat(screen.getByText('Balance')).color);
  });
});
