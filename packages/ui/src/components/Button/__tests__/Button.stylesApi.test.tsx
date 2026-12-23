import React from 'react';
import { render } from '@testing-library/react-native';
import { StyleSheet, Text as RNText } from 'react-native';

import { ThemeScope } from '../../../core/theme/ThemeProvider';
import { Loader } from '../../Loader';
import { Button } from '../Button';
import type { ButtonProps } from '../types';

const flat = (element: any) =>
  StyleSheet.flatten(
    typeof element.props.style === 'function' ? element.props.style({ pressed: false }) : element.props.style
  );

describe('Button styles API', () => {
  it('applies instance styles to the root, label and sections', () => {
    const { getByTestId, getByText } = render(
      <Button
        testID="btn"
        title="Save"
        startSection={<RNText testID="start">s</RNText>}
        endSection={<RNText testID="end">e</RNText>}
        styles={{
          root: { borderWidth: 3 },
          label: { letterSpacing: 2 },
          startSection: { marginEnd: 21 },
          endSection: { marginStart: 22 },
        }}
      />
    );
    expect(flat(getByTestId('btn')).borderWidth).toBe(3);
    expect(flat(getByText('Save')).letterSpacing).toBe(2);
    expect(flat(getByTestId('start').parent!.parent!).marginEnd).toBe(21);
    expect(flat(getByTestId('end').parent!.parent!).marginStart).toBe(22);
  });

  it('lets the instance style win over styles.root', () => {
    const { getByTestId } = render(
      <Button testID="btn" title="Save" styles={{ root: { borderWidth: 3, borderRadius: 1 } }} style={{ borderWidth: 5 }} />
    );
    const style = flat(getByTestId('btn'));
    expect(style.borderWidth).toBe(5);
    expect(style.borderRadius).toBe(1);
  });

  it('styles the loader while loading', () => {
    const { UNSAFE_getByType } = render(<Button title="Save" loading styles={{ loader: { marginEnd: 33 } }} />);
    expect(flat(UNSAFE_getByType(Loader)).marginEnd).toBe(33);
  });

  it('reads theme.components.Button.styles, with instance styles layered on top', () => {
    const { getByTestId, getByText } = render(
      <ThemeScope theme={{ components: { Button: { styles: { root: { borderWidth: 4 }, label: { letterSpacing: 3 } } } } }}>
        <Button testID="themed" title="Themed" />
        <Button testID="own" title="Own" styles={{ root: { borderWidth: 6 } }} />
      </ThemeScope>
    );
    expect(flat(getByTestId('themed')).borderWidth).toBe(4);
    expect(flat(getByText('Themed')).letterSpacing).toBe(3);
    expect(flat(getByTestId('own')).borderWidth).toBe(6);
    expect(flat(getByText('Own')).letterSpacing).toBe(3);
  });

  it('calls the function form with the theme and the props', () => {
    const styles = jest.fn((_theme: unknown, props: ButtonProps) => ({
      label: { letterSpacing: props.size === 'lg' ? 4 : 1 },
    }));
    const { getByText } = render(<Button title="Big" size="lg" styles={styles} />);
    expect(styles.mock.calls[0][0]).toHaveProperty('colors');
    expect(flat(getByText('Big')).letterSpacing).toBe(4);
  });

  it('keeps the built-in disabled opacity unless the theme sets states.disabledOpacity', () => {
    const { getByTestId } = render(
      <>
        <Button testID="plain" title="Off" disabled />
        <ThemeScope theme={{ states: { disabledOpacity: 0.3 } }}>
          <Button testID="faded" title="Off" disabled variant="filled" />
          <Button testID="enabled" title="On" variant="filled" />
        </ThemeScope>
      </>
    );
    expect(flat(getByTestId('plain')).opacity).toBe(0.5);
    const faded = flat(getByTestId('faded'));
    expect(faded.opacity).toBe(0.3);
    expect(faded.backgroundColor).toBe(flat(getByTestId('enabled')).backgroundColor);
  });
});
