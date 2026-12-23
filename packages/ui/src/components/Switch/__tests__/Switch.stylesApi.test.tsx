import React from 'react';
import { StyleSheet } from 'react-native';
import { configure, render, screen } from '@testing-library/react-native';

import { DEFAULT_THEME } from '../../../core/theme/defaultTheme';
import { ThemeScope } from '../../../core/theme/ThemeProvider';
import { Switch } from '../Switch';
import type { SwitchProps } from '../types';

configure({ defaultIncludeHiddenElements: true });

const flat = (node: any) => (StyleSheet.flatten(node.props.style) || {}) as Record<string, unknown>;
/** The host node with `testID` in the rendered JSON tree. */
const findHost = (node: any, testID: string): any => {
  if (!node || typeof node !== 'object') return null;
  if (Array.isArray(node)) return node.map((child) => findHost(child, testID)).find(Boolean) ?? null;
  if (node.props?.testID === testID) return node;
  return findHost(node.children ?? [], testID);
};
/** The track is the control's only child; the thumb is the track's. */
const track = (testID = 'sw') => findHost(screen.toJSON(), testID).children[0];
const thumb = (testID = 'sw') => track(testID).children[0];

describe('Switch styles API', () => {
  it('applies instance styles to each part', () => {
    const { toJSON } = render(
      <Switch
        testID="sw"
        label="Wi-Fi"
        description="Home network"
        helperText="Hint"
        style={{ marginTop: 9 }}
        styles={{
          root: { marginTop: 1, marginBottom: 2 },
          control: { marginStart: 3 },
          track: { borderRadius: 4 },
          thumb: { borderRadius: 5 },
          label: { letterSpacing: 6 },
          description: { letterSpacing: 7 },
          helperText: { letterSpacing: 8 },
        }}
      />
    );
    const root = flat(toJSON());
    expect(root.marginTop).toBe(9);
    expect(root.marginBottom).toBe(2);
    expect(flat(screen.getByTestId('sw')).marginStart).toBe(3);
    expect(flat(track()).borderRadius).toBe(4);
    expect(flat(thumb()).borderRadius).toBe(5);
    expect(flat(screen.getByText('Wi-Fi')).letterSpacing).toBe(6);
    expect(flat(screen.getByText('Home network')).letterSpacing).toBe(7);
    expect(flat(screen.getByText('Hint')).letterSpacing).toBe(8);
  });

  it('reads theme.components.Switch.styles under the instance styles', () => {
    render(
      <ThemeScope theme={{ components: { Switch: { styles: { track: { borderRadius: 4 }, thumb: { borderRadius: 1 } } } } }}>
        <Switch testID="sw" label="Wi-Fi" styles={{ thumb: { borderRadius: 2 } }} />
      </ThemeScope>
    );
    expect(flat(track()).borderRadius).toBe(4);
    expect(flat(thumb()).borderRadius).toBe(2);
  });

  it('calls the function form with the theme and the props', () => {
    const styles = (_theme: unknown, props: SwitchProps) => ({ track: { borderRadius: props.checked ? 3 : 0 } });
    render(<Switch testID="sw" label="Wi-Fi" checked onChange={() => {}} styles={styles} />);
    expect(flat(track()).borderRadius).toBe(3);
  });

  it('grays out when disabled unless the theme sets states.disabledOpacity', () => {
    const plain = render(<Switch testID="sw" label="Wi-Fi" checked disabled onChange={() => {}} />);
    expect(flat(track()).opacity).toBe(0.5);
    expect(flat(track()).backgroundColor).toBe(DEFAULT_THEME.backgrounds.disabled);
    expect(flat(plain.toJSON()).opacity).toBeUndefined();
    plain.unmount();

    const faded = render(
      <ThemeScope theme={{ states: { disabledOpacity: 0.4 } }}>
        <Switch testID="sw" label="Wi-Fi" checked disabled onChange={() => {}} />
        <Switch testID="on" label="Bluetooth" checked onChange={() => {}} />
      </ThemeScope>
    );
    expect(flat(track()).opacity).toBe(1);
    expect(flat(track()).backgroundColor).toBe(flat(track('on')).backgroundColor);
    expect(flat(thumb()).backgroundColor).toBe(flat(thumb('on')).backgroundColor);
    expect(flat((faded.toJSON() as any[])[0]).opacity).toBe(0.4);
  });
});
