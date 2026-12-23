import React from 'react';
import { render } from '@testing-library/react-native';
import { StyleSheet, Text as RNText } from 'react-native';

jest.mock('react-native', () => {
  const RN = jest.requireActual('react-native');
  const React = require('react');
  RN.Modal = ({ children, ...props }: any) => React.createElement(RN.View, props, children);
  return RN;
});

jest.mock('react-native-safe-area-context', () => ({
  SafeAreaInsetsContext: require('react').createContext(null),
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

jest.mock('../../../core/providers/DirectionProvider', () => ({
  useDirection: () => ({ isRTL: (globalThis as any).__TEST_RTL__ === true }),
}));

jest.mock('../../../core/theme/ThemeProvider', () => ({
  useTheme: () => ({
    colorScheme: 'light',
    backgrounds: { surface: '#FFFFFF', subtle: '#F8FAFC' },
    colors: { gray: ['#f8fafc', '#f1f5f9', '#e2e8f0', '#cbd5f5', '#94a3b8', '#64748b', '#475569'] },
    text: { primary: '#0f172a' },
  }),
}));

jest.mock('../../Button/Button', () => {
  const React = require('react');
  const { Pressable, Text } = require('react-native');
  return {
    Button: ({ children, onPress, testID = 'dialog-close-btn', ...rest }: any) => (
      React.createElement(Pressable, { role: 'button', onPress, testID, ...rest }, children ?? React.createElement(Text, null, 'Close'))
    ),
  };
});

jest.mock('../../Text/Text', () => {
  const React = require('react');
  const { Text } = require('react-native');
  return { Text: ({ children, ...rest }: any) => React.createElement(Text, rest, children) };
});

jest.mock('../../Icon', () => {
  const React = require('react');
  const { View } = require('react-native');
  return { Icon: ({ name }: { name: string }) => React.createElement(View, { testID: `icon-${name}` }) };
});

const mockKeyboard = { height: 0, calls: [] as Array<{ enabled?: boolean }> };
jest.mock('../../../hooks/useKeyboardHeight/useKeyboardHeight', () => ({
  useKeyboardHeight: (options: { enabled?: boolean } = {}) => {
    mockKeyboard.calls.push(options);
    return options.enabled === false ? 0 : mockKeyboard.height;
  },
}));

import { Dialog } from '../Dialog';

const flat = (node: any) => StyleSheet.flatten(node.props.style) as Record<string, any>;

function backdropOf(panel: any) {
  for (let current = panel.parent; current; current = current.parent) {
    if (typeof current.type === 'string' && flat(current)?.position === 'absolute' && flat(current)?.top === 0) return current;
  }
  throw new Error('no backdrop');
}

describe('Dialog footer and the keyboard', () => {
  beforeEach(() => {
    mockKeyboard.height = 300;
    mockKeyboard.calls = [];
  });

  it('lifts a dialog with a footer above the keyboard', () => {
    const { getByTestId } = render(
      <Dialog opened testID="panel" title="Reply" footer={<RNText>Send</RNText>} onClose={jest.fn()}>
        <RNText>Body</RNText>
      </Dialog>
    );
    expect(flat(backdropOf(getByTestId('panel'))).paddingBottom).toBe(300);
  });

  it('shortens a bottom sheet by the keyboard height', () => {
    const { getByTestId } = render(
      <Dialog opened variant="bottomsheet" testID="panel" h={700} title="Reply" footer={<RNText>Send</RNText>} onClose={jest.fn()}>
        <RNText>Body</RNText>
      </Dialog>
    );
    expect(flat(getByTestId('panel')).maxHeight).toBe(400);
    expect(flat(backdropOf(getByTestId('panel'))).paddingBottom).toBe(300);
  });

  it('pads a fullscreen dialog instead, since it fills the window', () => {
    const { getByTestId } = render(
      <Dialog opened variant="fullscreen" testID="panel" title="Reply" footer={<RNText>Send</RNText>} onClose={jest.fn()}>
        <RNText>Body</RNText>
      </Dialog>
    );
    expect(flat(getByTestId('panel')).paddingBottom).toBe(300);
    expect(flat(backdropOf(getByTestId('panel'))).paddingBottom).toBeUndefined();
  });

  it('does not track the keyboard for a dialog without a footer', () => {
    const { getByTestId } = render(
      <Dialog opened testID="panel" title="Reply" onClose={jest.fn()}>
        <RNText>Body</RNText>
      </Dialog>
    );
    expect(mockKeyboard.calls.every((options) => options.enabled === false)).toBe(true);
    expect(flat(backdropOf(getByTestId('panel'))).paddingBottom).toBeUndefined();
  });
});
