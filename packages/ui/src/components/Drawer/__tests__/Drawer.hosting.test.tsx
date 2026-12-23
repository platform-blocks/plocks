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

import { Drawer } from '../Drawer';
import type { DrawerProps } from '../types';
import { Dialog } from '../../Dialog/Dialog';
import { OverlayProvider } from '../../../core/providers/OverlayProvider';
import { OverlayRenderer } from '../../../core/providers/OverlayRenderer';
import { __resetOverlayHostsForTests } from '../../../core/overlay/OverlayHost';
import { __resetLayerStackForTests, getLayerStackSnapshot, handleBackPress } from '../../../core/overlay/layerStack';

beforeEach(() => {
  __resetLayerStackForTests();
  __resetOverlayHostsForTests();
  (globalThis as any).__TEST_RTL__ = false;
});

/** The mocked RN Modal (a View carrying the Modal props) `node` renders inside, if any. */
const modalWindowOf = (node: any) => {
  for (let current = node.parent; current; current = current.parent) {
    if (current.props?.transparent === true && current.props?.animationType === 'none') return current;
  }
  return null;
};

function Field() {
  const [value, setValue] = React.useState('');
  return <TextInput testID="field" value={value} onChangeText={setValue} />;
}

interface AppProps {
  drawer?: Partial<DrawerProps>;
  /** Render the drawer inside the dialog's children instead of beside it. */
  nested?: boolean;
}

function App({ drawer, nested = false }: AppProps) {
  const [dialogOpened, setDialogOpened] = React.useState(false);
  const [drawerOpened, setDrawerOpened] = React.useState(false);
  const panel = (
    <Drawer
      opened={drawerOpened}
      title="Filters"
      testID="panel"
      transitionDuration={0}
      withOverlay={false}
      onClose={() => setDrawerOpened(false)}
      {...drawer}
    >
      <Field />
    </Drawer>
  );
  return (
    <OverlayProvider>
      <RNText testID="toggle-dialog" onPress={() => setDialogOpened((value) => !value)}>Dialog</RNText>
      <RNText testID="toggle-drawer" onPress={() => setDrawerOpened((value) => !value)}>Drawer</RNText>
      <Dialog opened={dialogOpened} title="Edit" testID="dialog" transitionDuration={0} onClose={() => setDialogOpened(false)}>
        <RNText>Dialog body</RNText>
        {nested ? panel : null}
      </Dialog>
      {nested ? null : panel}
      <OverlayRenderer />
    </OverlayProvider>
  );
}

describe('Drawer in the overlay layer, with a Dialog open', () => {
  it('a non-modal drawer opened over a dialog renders inside that dialog window, above it', () => {
    const { getByTestId } = render(<App />);
    fireEvent.press(getByTestId('toggle-dialog'));
    fireEvent.press(getByTestId('toggle-drawer'));

    const dialogWindow = modalWindowOf(getByTestId('dialog'));
    expect(dialogWindow).not.toBeNull();
    expect(modalWindowOf(getByTestId('panel'))).toBe(dialogWindow);

    // Later in the window than the dialog card: drawn above it.
    const order = dialogWindow.findAll((node: any) => typeof node.type === 'string' && (node.props.testID === 'dialog' || node.props.testID === 'panel'))
      .map((node: any) => node.props.testID);
    expect(order).toEqual(['dialog', 'panel']);
  });

  it('back closes the drawer first, then the dialog', () => {
    const { getByTestId, queryByTestId } = render(<App />);
    fireEvent.press(getByTestId('toggle-dialog'));
    fireEvent.press(getByTestId('toggle-drawer'));

    act(() => {
      expect(handleBackPress()).toBe(true);
    });
    expect(queryByTestId('panel')).toBeNull();
    expect(queryByTestId('dialog')).not.toBeNull();

    act(() => {
      expect(handleBackPress()).toBe(true);
    });
    expect(queryByTestId('dialog')).toBeNull();
    expect(getLayerStackSnapshot()).toHaveLength(0);
  });

  it('a drawer that was already open stays in the app layer, under a dialog opened later', () => {
    const { getByTestId, queryByTestId } = render(<App />);
    fireEvent.press(getByTestId('toggle-drawer'));
    fireEvent.changeText(getByTestId('field'), 'boots');
    fireEvent.press(getByTestId('toggle-dialog'));

    expect(modalWindowOf(getByTestId('panel'))).toBeNull();
    // Not moved, so not remounted.
    expect(getByTestId('field').props.value).toBe('boots');

    // The dialog is the top layer: back closes it and leaves the drawer.
    act(() => {
      handleBackPress();
    });
    expect(queryByTestId('dialog')).toBeNull();
    expect(queryByTestId('panel')).not.toBeNull();
  });

  it('moves to the app layer when the dialog it was opened over goes away', () => {
    const { getByTestId } = render(<App />);
    fireEvent.press(getByTestId('toggle-dialog'));
    fireEvent.press(getByTestId('toggle-drawer'));
    expect(modalWindowOf(getByTestId('panel'))).not.toBeNull();

    fireEvent.press(getByTestId('toggle-dialog'));
    expect(getByTestId('panel')).toBeTruthy();
    expect(modalWindowOf(getByTestId('panel'))).toBeNull();
  });

  it('picks its host again each time it opens', () => {
    const { getByTestId } = render(<App />);
    fireEvent.press(getByTestId('toggle-drawer'));
    expect(modalWindowOf(getByTestId('panel'))).toBeNull();
    fireEvent.press(getByTestId('toggle-drawer'));

    fireEvent.press(getByTestId('toggle-dialog'));
    fireEvent.press(getByTestId('toggle-drawer'));
    expect(modalWindowOf(getByTestId('panel'))).toBe(modalWindowOf(getByTestId('dialog')));
  });

  it('opens over the topmost of several dialogs', () => {
    function Stacked() {
      const [drawerOpened, setDrawerOpened] = React.useState(false);
      return (
        <OverlayProvider>
          <RNText testID="toggle-drawer" onPress={() => setDrawerOpened(true)}>Drawer</RNText>
          <Dialog opened title="First" testID="first" transitionDuration={0} onClose={jest.fn()}>
            <Dialog opened title="Second" testID="second" transitionDuration={0} onClose={jest.fn()}>
              <RNText>Second body</RNText>
            </Dialog>
          </Dialog>
          <Drawer opened={drawerOpened} title="Filters" testID="panel" withOverlay={false} transitionDuration={0}>
            <RNText>Drawer body</RNText>
          </Drawer>
          <OverlayRenderer />
        </OverlayProvider>
      );
    }
    const { getByTestId } = render(<Stacked />);
    fireEvent.press(getByTestId('toggle-drawer'));
    expect(modalWindowOf(getByTestId('panel'))).toBe(modalWindowOf(getByTestId('second')));
  });

  it('a drawer rendered inside a dialog is hosted by it, kept-mounted ones included', () => {
    const { getByTestId } = render(<App nested drawer={{ keepMounted: true, withOverlay: true }} />);
    fireEvent.press(getByTestId('toggle-dialog'));
    fireEvent.press(getByTestId('toggle-drawer'));
    expect(modalWindowOf(getByTestId('panel'))).toBe(modalWindowOf(getByTestId('dialog')));
  });

  it('a kept-mounted drawer rendered outside the dialog stays in the app layer, keeping its state', () => {
    const { getByTestId } = render(<App drawer={{ keepMounted: true }} />);
    fireEvent.press(getByTestId('toggle-drawer'));
    fireEvent.changeText(getByTestId('field'), 'boots');
    fireEvent.press(getByTestId('toggle-drawer'));

    fireEvent.press(getByTestId('toggle-dialog'));
    fireEvent.press(getByTestId('toggle-drawer'));
    expect(modalWindowOf(getByTestId('panel'))).toBeNull();
    expect(getByTestId('field').props.value).toBe('boots');
  });

  it('a modal drawer hosts a non-modal one opened over it', () => {
    function Two() {
      const [second, setSecond] = React.useState(false);
      return (
        <OverlayProvider>
          <RNText testID="open-second" onPress={() => setSecond(true)}>Open</RNText>
          <Drawer opened title="Modal" testID="modal-panel" transitionDuration={0}>
            <RNText>Modal drawer</RNText>
          </Drawer>
          <Drawer opened={second} title="Side" testID="side-panel" position="left" withOverlay={false} transitionDuration={0}>
            <RNText>Side drawer</RNText>
          </Drawer>
          <OverlayRenderer />
        </OverlayProvider>
      );
    }
    const { getByTestId } = render(<Two />);
    fireEvent.press(getByTestId('open-second'));
    expect(modalWindowOf(getByTestId('side-panel'))).toBe(modalWindowOf(getByTestId('modal-panel')));
  });
});

describe('Drawer: adding and removing the footer while open', () => {
  function Harness({ mode, ...props }: Partial<DrawerProps> & { mode: 'prop' | 'child' }) {
    const [withFooter, setWithFooter] = React.useState(false);
    return (
      <>
        <RNText testID="toggle-footer" onPress={() => setWithFooter((value) => !value)}>Toggle footer</RNText>
        <Drawer
          opened
          title="Filters"
          transitionDuration={0}
          footer={mode === 'prop' && withFooter ? <RNText>Apply</RNText> : undefined}
          {...props}
        >
          <Field />
          {mode === 'child' && withFooter && <Drawer.Footer><RNText>Apply</RNText></Drawer.Footer>}
        </Drawer>
      </>
    );
  }
  const scrollViewOf = (node: any) => {
    for (let current = node.parent; current; current = current.parent) {
      if (current.type === 'RCTScrollView') return current;
    }
    return null;
  };

  it.each([
    ['prop', {}],
    ['child', {}],
    ['prop', { withOverlay: false }],
    ['child', { keepMounted: true }],
  ] as const)('footer as %s %j keeps the body mounted', (mode, props) => {
    const { getByTestId, queryByTestId } = render(<Harness mode={mode} {...props} />);
    const field = getByTestId('field');
    const scroll = scrollViewOf(field);
    expect(scroll).not.toBeNull();
    fireEvent.changeText(field, 'boots');

    for (const shown of [true, false, true]) {
      fireEvent.press(getByTestId('toggle-footer'));
      expect(queryByTestId('drawer-footer') !== null).toBe(shown);
      expect(getByTestId('field')).toBe(field);
      expect(getByTestId('field').props.value).toBe('boots');
      expect(scrollViewOf(getByTestId('field'))).toBe(scroll);
    }
  });
});
