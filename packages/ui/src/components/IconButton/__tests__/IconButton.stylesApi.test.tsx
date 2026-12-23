import React from 'react';
import { render } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import { ThemeScope } from '../../../core/theme/ThemeProvider';
import { Icon } from '../../Icon/Icon';
import { Loader } from '../../Loader';
import { IconButton } from '../IconButton';
import type { IconButtonProps } from '../types';

jest.mock('../../../hooks/useHaptics', () => ({
  useHaptics: () => ({ impactPressIn: jest.fn(), impactPressOut: jest.fn() }),
}));

const flat = (element: any) =>
  (StyleSheet.flatten(
    typeof element.props.style === 'function' ? element.props.style({ pressed: false }) : element.props.style
  ) || {}) as Record<string, unknown>;

describe('IconButton styles API', () => {
  it('applies instance styles to the root and the icon, `style` winning over styles.root', () => {
    const { getByTestId, UNSAFE_getByType } = render(
      <IconButton
        icon="heart"
        accessibilityLabel="Like"
        testID="btn"
        style={{ borderWidth: 9 }}
        styles={{ root: { borderWidth: 3, borderStyle: 'dashed' }, icon: { marginTop: 2 } }}
      />
    );
    const root = flat(getByTestId('btn'));
    expect(root.borderWidth).toBe(9);
    expect(root.borderStyle).toBe('dashed');
    expect(flat(UNSAFE_getByType(Icon)).marginTop).toBe(2);
  });

  it('styles the loader while loading', () => {
    const { UNSAFE_getByType } = render(
      <IconButton icon="heart" accessibilityLabel="Like" loading styles={{ loader: { marginTop: 4 } }} />
    );
    expect(flat(UNSAFE_getByType(Loader)).marginTop).toBe(4);
  });

  it('reads theme.components.IconButton.styles under the instance styles', () => {
    const { getByTestId, UNSAFE_getByType } = render(
      <ThemeScope theme={{ components: { IconButton: { styles: { root: { borderWidth: 4 }, icon: { marginTop: 1 } } } } }}>
        <IconButton icon="heart" accessibilityLabel="Like" testID="btn" styles={{ icon: { marginTop: 5 } }} />
      </ThemeScope>
    );
    expect(flat(getByTestId('btn')).borderWidth).toBe(4);
    expect(flat(UNSAFE_getByType(Icon)).marginTop).toBe(5);
  });

  it('calls the function form with the theme and the props', () => {
    const styles = (_theme: unknown, props: IconButtonProps) => ({ root: { borderWidth: props.icon === 'heart' ? 3 : 1 } });
    const { getByTestId } = render(<IconButton icon="heart" accessibilityLabel="Like" testID="btn" styles={styles} />);
    expect(flat(getByTestId('btn')).borderWidth).toBe(3);
  });

  it('uses theme.states.disabledOpacity for a disabled icon button when set', () => {
    const { getByTestId } = render(
      <>
        <IconButton icon="heart" accessibilityLabel="Like" testID="plain" disabled />
        <ThemeScope theme={{ states: { disabledOpacity: 0.3 } }}>
          <IconButton icon="heart" accessibilityLabel="Like" testID="faded" variant="filled" disabled />
          <IconButton icon="heart" accessibilityLabel="Like" testID="enabled" variant="filled" />
        </ThemeScope>
      </>
    );
    expect(flat(getByTestId('plain')).opacity).toBe(0.5);
    expect(flat(getByTestId('faded')).opacity).toBe(0.3);
    expect(flat(getByTestId('faded')).backgroundColor).toBe(flat(getByTestId('enabled')).backgroundColor);
  });
});
