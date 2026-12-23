import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { Text as RNText, TextInput } from 'react-native';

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

import { Dialog } from '../Dialog';
import { splitFooter } from '../shared';
import type { DialogProps } from '../types';
import { __resetLayerStackForTests } from '../../../core/overlay/layerStack';

beforeEach(() => __resetLayerStackForTests());

let mounts = 0;

/** A field with local state: a remount resets its value and counts again. */
function Field() {
  const [value, setValue] = React.useState('');
  React.useEffect(() => {
    mounts += 1;
  }, []);
  return <TextInput testID="field" value={value} onChangeText={setValue} />;
}

const scrollViewOf = (node: any) => {
  for (let current = node.parent; current; current = current.parent) {
    if (current.type === 'RCTScrollView') return current;
  }
  return null;
};

type Mode = 'prop' | 'child';

function Harness({ mode, initialFooter = false, ...props }: Partial<DialogProps> & { mode: Mode; initialFooter?: boolean }) {
  const [withFooter, setWithFooter] = React.useState(initialFooter);
  const [opened, setOpened] = React.useState(true);
  return (
    <>
      <RNText testID="toggle-footer" onPress={() => setWithFooter((value) => !value)}>Toggle footer</RNText>
      <RNText testID="toggle-open" onPress={() => setOpened((value) => !value)}>Toggle open</RNText>
      <Dialog
        opened={opened}
        title="Edit"
        transitionDuration={0}
        onClose={() => setOpened(false)}
        footer={mode === 'prop' && withFooter ? <RNText>Save</RNText> : undefined}
        {...props}
      >
        <Field />
        {mode === 'child' && withFooter && <Dialog.Footer><RNText>Save</RNText></Dialog.Footer>}
      </Dialog>
    </>
  );
}

/** Types into the field, then adds, removes and re-adds the footer, checking nothing was remounted. */
function expectStableAcrossFooterToggles(utils: ReturnType<typeof render>, startsWithFooter: boolean) {
  const { getByTestId, queryByTestId } = utils;
  const mountsBefore = mounts;
  const field = getByTestId('field');
  const scroll = scrollViewOf(field);
  expect(scroll).not.toBeNull();
  fireEvent.changeText(field, 'draft');
  expect(getByTestId('field').props.value).toBe('draft');

  let footerShown = startsWithFooter;
  for (let i = 0; i < 3; i += 1) {
    fireEvent.press(getByTestId('toggle-footer'));
    footerShown = !footerShown;
    expect(queryByTestId('dialog-footer') !== null).toBe(footerShown);
    const now = getByTestId('field');
    // Same host instance, same state, and still inside the same scroll view
    // (which is what holds the scroll offset).
    expect(now).toBe(field);
    expect(now.props.value).toBe('draft');
    expect(scrollViewOf(now)).toBe(scroll);
  }
  expect(mounts).toBe(mountsBefore);
}

describe('splitFooter', () => {
  it('returns the children untouched when there is no footer', () => {
    const children = [<RNText key="a">A</RNText>, false];
    expect(splitFooter(children).body).toBe(children);
    expect(splitFooter(children).footer).toBeNull();
  });

  it('blanks the footer in place, keeping the shape of the children', () => {
    const a = <RNText>A</RNText>;
    const b = <RNText>B</RNText>;
    const slot = splitFooter([a, <Dialog.Footer key="f" style={{ gap: 4 }}><RNText>Save</RNText></Dialog.Footer>, b]);
    expect(slot.body).toEqual([a, null, b]);
    expect((slot.body as unknown[])[0]).toBe(a);
    expect(slot.footerStyle).toEqual({ gap: 4 });
    expect(React.isValidElement(slot.footer)).toBe(true);
  });

  it('looks through fragments and keeps them', () => {
    const a = <RNText>A</RNText>;
    const slot = splitFooter(
      <React.Fragment key="group">
        {a}
        <Dialog.Footer><RNText>Save</RNText></Dialog.Footer>
      </React.Fragment>
    );
    const body = slot.body as React.ReactElement<{ children: unknown[] }>;
    expect(body.type).toBe(React.Fragment);
    expect(body.key).toBe('group');
    expect(body.props.children).toEqual([a, null]);
    expect(slot.footer).not.toBeNull();
  });

  it('a lone footer leaves an empty body', () => {
    const slot = splitFooter(<Dialog.Footer><RNText>Save</RNText></Dialog.Footer>);
    expect(slot.body).toBeNull();
    expect(slot.footer).not.toBeNull();
  });
});

describe('Dialog: adding and removing the footer while open', () => {
  beforeEach(() => {
    mounts = 0;
  });

  describe.each(['prop', 'child'] as const)('footer as %s', (mode) => {
    it('bottom sheet keeps the body mounted', () => {
      expectStableAcrossFooterToggles(render(<Harness mode={mode} variant="bottomsheet" />), false);
    });

    it('scrollable modal dialog keeps the body mounted', () => {
      expectStableAcrossFooterToggles(render(<Harness mode={mode} scrollable />), false);
    });

    it('scrollable fullscreen dialog keeps the body mounted', () => {
      expectStableAcrossFooterToggles(render(<Harness mode={mode} variant="fullscreen" scrollable />), false);
    });

    it.each(['modal', 'fullscreen'] as const)('%s dialog that opened with a footer keeps the body mounted when it goes and returns', (variant) => {
      expectStableAcrossFooterToggles(render(<Harness mode={mode} variant={variant} initialFooter />), true);
    });

    it('with stickyFooter={false} too', () => {
      expectStableAcrossFooterToggles(render(<Harness mode={mode} variant="bottomsheet" stickyFooter={false} />), false);
    });
  });

  it('a plain modal dialog stays in the scroll view once a footer has put it there', () => {
    const { getByTestId } = render(<Harness mode="prop" />);
    expect(scrollViewOf(getByTestId('field'))).toBeNull();

    fireEvent.press(getByTestId('toggle-footer'));
    const field = getByTestId('field');
    const scroll = scrollViewOf(field);
    expect(scroll).not.toBeNull();
    fireEvent.changeText(field, 'draft');

    fireEvent.press(getByTestId('toggle-footer'));
    expect(getByTestId('field')).toBe(field);
    expect(getByTestId('field').props.value).toBe('draft');
    expect(scrollViewOf(getByTestId('field'))).toBe(scroll);
  });

  it('forgets that when it closes: reopened without a footer it is a plain dialog again', () => {
    const { getByTestId } = render(<Harness mode="prop" initialFooter />);
    fireEvent.press(getByTestId('toggle-footer'));
    expect(scrollViewOf(getByTestId('field'))).not.toBeNull();

    act(() => {
      fireEvent.press(getByTestId('toggle-open'));
    });
    act(() => {
      fireEvent.press(getByTestId('toggle-open'));
    });
    expect(scrollViewOf(getByTestId('field'))).toBeNull();
  });
});
