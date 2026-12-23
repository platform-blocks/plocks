import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { Dimensions, StyleSheet, Text as RNText } from 'react-native';
import * as Reanimated from 'react-native-reanimated';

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
import { resolveDrawerSide, resolveDrawerSize } from '../Drawer';
import { useDialogCloseGuard } from '../../Dialog/closeGuard';
import { __resetLayerStackForTests, handleBackPress } from '../../../core/overlay/layerStack';

const HIDDEN = { includeHiddenElements: true };
const flat = (node: any) => StyleSheet.flatten(node.props.style) as Record<string, any>;
const transformOf = (node: any) => Object.assign({}, ...(flat(node).transform ?? [])) as Record<string, number>;

/** Drives the PanResponder handlers on `node` through one horizontal drag. */
function dragHorizontally(node: any, dx: number, { ms = 400 } = {}) {
  const event = (x: number, previousX: number, time: number) => ({
    nativeEvent: {},
    touchHistory: {
      numberActiveTouches: 1,
      indexOfSingleActiveTouch: 0,
      mostRecentTimeStamp: time,
      touchBank: [{
        touchActive: true,
        startPageX: 300, startPageY: 100, startTimeStamp: 1000,
        currentPageX: x, currentPageY: 100, currentTimeStamp: time,
        previousPageX: previousX, previousPageY: 100, previousTimeStamp: time - 1,
      }],
    },
  });
  const nudge = 300 + Math.sign(dx) * 10;
  const end = nudge + dx;
  let claimed = false;
  act(() => {
    node.props.onStartShouldSetResponderCapture({ ...event(300, 300, 1000), nativeEvent: { touches: [{}] } });
    claimed = node.props.onMoveShouldSetResponderCapture(event(nudge, 300, 1010));
    if (!claimed) return;
    node.props.onResponderGrant(event(nudge, 300, 1010));
    node.props.onResponderMove(event(end, nudge, 1010 + ms));
    node.props.onResponderRelease(event(end, end, 1010 + ms));
  });
  return claimed;
}

const flush = () => act(async () => {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
});

beforeEach(() => {
  __resetLayerStackForTests();
  (globalThis as any).__TEST_RTL__ = false;
});

function Harness(props: Partial<React.ComponentProps<typeof Drawer>> & { initiallyOpened?: boolean }) {
  const { initiallyOpened = true, onClose, ...rest } = props;
  const [opened, setOpened] = React.useState(initiallyOpened);
  return (
    <>
      <RNText testID="toggle" onPress={() => setOpened((value) => !value)}>Toggle</RNText>
      <Drawer
        opened={opened}
        title="Filters"
        testID="panel"
        onClose={() => {
          onClose?.();
          setOpened(false);
        }}
        {...rest}
      >
        {rest.children ?? <RNText>Drawer body</RNText>}
      </Drawer>
    </>
  );
}

describe('Drawer helpers', () => {
  it('resolves start / end against the reading direction', () => {
    expect(resolveDrawerSide('start', false)).toBe('left');
    expect(resolveDrawerSide('end', false)).toBe('right');
    expect(resolveDrawerSide('start', true)).toBe('right');
    expect(resolveDrawerSide('end', true)).toBe('left');
    expect(resolveDrawerSide('top', true)).toBe('top');
  });

  it('resolves size tokens, px, percentages and auto', () => {
    expect(resolveDrawerSize('md')).toBe(400);
    expect(resolveDrawerSize(320)).toBe(320);
    expect(resolveDrawerSize('40%')).toBe('40%');
    expect(resolveDrawerSize('auto')).toBeUndefined();
  });
});

describe('Drawer', () => {
  it('renders nothing while closed, and its title and content when opened', () => {
    const { queryByText, getByTestId, getByText } = render(<Harness initiallyOpened={false} />);
    expect(queryByText('Drawer body')).toBeNull();
    fireEvent.press(getByTestId('toggle'));
    expect(getByText('Filters')).toBeTruthy();
    expect(getByText('Drawer body')).toBeTruthy();
  });

  it('docks to the right edge by default, at the md size', () => {
    const { getByTestId } = render(<Harness />);
    expect(flat(getByTestId('panel'))).toMatchObject({ position: 'absolute', right: 0, top: 0, bottom: 0, width: 400 });
    expect(transformOf(getByTestId('panel')).translateX).toBe(0);
  });

  it.each([
    ['left', { left: 0, width: 300 }],
    ['top', { top: 0, left: 0, right: 0, height: 300 }],
    ['bottom', { bottom: 0, left: 0, right: 0, height: 300 }],
  ] as const)('docks to the %s edge', (position, expected) => {
    const { getByTestId } = render(<Harness position={position} size={300} />);
    expect(flat(getByTestId('panel'))).toMatchObject(expected);
  });

  it('start / end follow RTL', () => {
    (globalThis as any).__TEST_RTL__ = true;
    const { getByTestId } = render(<Harness position="start" />);
    expect(flat(getByTestId('panel')).right).toBe(0);
    expect(flat(getByTestId('panel')).left).toBeUndefined();
  });

  it("size='auto' leaves the panel to fit its content", () => {
    const { getByTestId } = render(<Harness size="auto" />);
    expect(flat(getByTestId('panel')).width).toBeUndefined();
  });

  it('rounds only the inner corners', () => {
    const { getByTestId } = render(<Harness radius={12} />);
    expect(flat(getByTestId('panel'))).toMatchObject({ borderTopLeftRadius: 12, borderBottomLeftRadius: 12 });
    expect(flat(getByTestId('panel')).borderTopRightRadius).toBeUndefined();
  });

  it('covers the viewport below fullScreenBelow', () => {
    const { getByTestId } = render(<Harness fullScreenBelow={Dimensions.get('window').width + 1} radius={12} />);
    const panel = flat(getByTestId('panel'));
    expect(panel).toMatchObject({ top: 0, right: 0, bottom: 0, left: 0 });
    expect(panel.width).toBeUndefined();
    expect(panel.borderTopLeftRadius).toBeUndefined();
  });

  it('closes from the close button and the backdrop', () => {
    const onClose = jest.fn();
    const { getByTestId, queryByText } = render(<Harness onClose={onClose} />);
    fireEvent.press(getByTestId('drawer-close-btn'));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(queryByText('Drawer body')).toBeNull();

    fireEvent.press(getByTestId('toggle'));
    fireEvent.press(getByTestId('drawer-backdrop', HIDDEN));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('withCloseButton={false} and closeOnBackdropPress={false} remove those ways out', () => {
    const { queryByTestId } = render(<Harness withCloseButton={false} closeOnBackdropPress={false} />);
    expect(queryByTestId('drawer-close-btn')).toBeNull();
    expect(queryByTestId('drawer-backdrop', HIDDEN)).toBeNull();
  });

  it('Android back closes it; closeOnEscape={false} swallows back without closing', () => {
    const onClose = jest.fn();
    const first = render(<Harness onClose={onClose} />);
    act(() => {
      expect(handleBackPress()).toBe(true);
    });
    expect(onClose).toHaveBeenCalledTimes(1);
    first.unmount();

    __resetLayerStackForTests();
    const stubborn = jest.fn();
    render(<Harness onClose={stubborn} closeOnEscape={false} />);
    act(() => {
      expect(handleBackPress()).toBe(true);
    });
    expect(stubborn).not.toHaveBeenCalled();
  });

  it('runs the slide transition in and out, and skips it at transitionDuration 0', () => {
    const timing = jest.spyOn(Reanimated, 'withTiming');
    try {
      const animated = render(<Harness />);
      expect(timing).toHaveBeenCalledWith(1, expect.objectContaining({ duration: 250 }));
      timing.mockClear();
      fireEvent.press(animated.getByTestId('drawer-close-btn'));
      expect(timing).toHaveBeenCalledWith(0, expect.objectContaining({ duration: 250 }), expect.any(Function));
      animated.unmount();

      timing.mockClear();
      const instant = render(<Harness transitionDuration={0} />);
      fireEvent.press(instant.getByTestId('drawer-close-btn'));
      expect(timing).not.toHaveBeenCalled();
      expect(instant.queryByText('Drawer body')).toBeNull();
    } finally {
      timing.mockRestore();
    }
  });

  it('is a modal dialog named by its title', () => {
    const { getByTestId, getByText } = render(<Harness />);
    const panel = getByTestId('panel');
    expect(panel.props.role).toBe('dialog');
    expect(panel.props.accessibilityViewIsModal).toBe(true);
    expect(panel.props['aria-labelledby']).toBe(getByText('Filters').props.nativeID);
    expect(getByTestId('drawer-close-btn').props.accessibilityLabel).toBe('Close drawer');
  });

  it('pins the footer prop and a Drawer.Footer child outside the scrolling body', () => {
    const insideScroll = (node: any) => {
      for (let current = node.parent; current; current = current.parent) {
        if (current.type === 'RCTScrollView') return true;
      }
      return false;
    };
    const viaProp = render(<Harness footer={<RNText>Apply</RNText>} />);
    expect(insideScroll(viaProp.getByText('Apply'))).toBe(false);
    expect(insideScroll(viaProp.getByText('Drawer body'))).toBe(true);
    viaProp.unmount();

    const viaChild = render(
      <Harness>
        <RNText>Drawer body</RNText>
        <Drawer.Footer><RNText>Apply</RNText></Drawer.Footer>
      </Harness>
    );
    expect(viaChild.getByTestId('drawer-footer')).toBeTruthy();
    expect(insideScroll(viaChild.getByText('Apply'))).toBe(false);
  });

  describe('non-modal (withOverlay={false})', () => {
    it('has no scrim and is not a modal view', () => {
      const { getByTestId, queryByTestId, getByText } = render(<Harness withOverlay={false} />);
      expect(queryByTestId('drawer-backdrop', HIDDEN)).toBeNull();
      expect(getByText('Drawer body')).toBeTruthy();
      expect(getByTestId('panel').props.accessibilityViewIsModal).toBeFalsy();
    });

    it('does not render in a modal window', () => {
      const { UNSAFE_root } = render(<Harness withOverlay={false} />);
      expect(UNSAFE_root.findAll((node: any) => node.props?.transparent === true && node.props?.animationType === 'none')).toHaveLength(0);
    });

    it('still closes on Android back', () => {
      const onClose = jest.fn();
      render(<Harness withOverlay={false} onClose={onClose} />);
      act(() => {
        expect(handleBackPress()).toBe(true);
      });
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });

  describe('keepMounted', () => {
    it('keeps the content mounted but hidden while closed, preserving its state', () => {
      function Counter() {
        const [count, setCount] = React.useState(0);
        return <RNText testID="count" onPress={() => setCount((value) => value + 1)}>{`Count ${count}`}</RNText>;
      }
      const { getByTestId, getByText, UNSAFE_root } = render(
        <Harness keepMounted transitionDuration={0}><Counter /></Harness>
      );
      fireEvent.press(getByTestId('count'));
      expect(getByText('Count 1')).toBeTruthy();

      fireEvent.press(getByTestId('drawer-close-btn'));
      const count = UNSAFE_root.find((node: any) => node.props?.testID === 'count' && typeof node.type === 'string');
      expect(count.props.children).toBe('Count 1');
      let hidden = false;
      for (let current = count.parent; current; current = current.parent) {
        if (typeof current.type === 'string' && StyleSheet.flatten(current.props.style)?.display === 'none') hidden = true;
      }
      expect(hidden).toBe(true);

      fireEvent.press(getByTestId('toggle'));
      expect(getByText('Count 1')).toBeTruthy();
    });
  });

  describe('swipe to dismiss', () => {
    it('dismisses when dragged far enough toward its edge', () => {
      const onClose = jest.fn();
      const { getByTestId } = render(<Harness onClose={onClose} />);
      expect(dragHorizontally(getByTestId('panel'), 300)).toBe(true);
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('springs back after a short drag', () => {
      const onClose = jest.fn();
      const { getByTestId } = render(<Harness onClose={onClose} />);
      dragHorizontally(getByTestId('panel'), 60, { ms: 2000 });
      expect(onClose).not.toHaveBeenCalled();
      expect(transformOf(getByTestId('panel')).translateX).toBe(0);
    });

    it('ignores a drag away from its edge, and any drag with withSwipe={false}', () => {
      const onClose = jest.fn();
      const first = render(<Harness onClose={onClose} />);
      expect(dragHorizontally(first.getByTestId('panel'), -300)).toBe(false);
      first.unmount();

      const second = render(<Harness onClose={onClose} withSwipe={false} />);
      expect(second.getByTestId('panel').props.onMoveShouldSetResponderCapture).toBeUndefined();
      expect(onClose).not.toHaveBeenCalled();
    });

    it('a left drawer dismisses on a leftward swipe', () => {
      const onClose = jest.fn();
      const { getByTestId } = render(<Harness position="left" onClose={onClose} />);
      expect(dragHorizontally(getByTestId('panel'), -300)).toBe(true);
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    // RN Modal takes any touch nobody claims on start, and its content is not
    // asked about moves after that: the panel must keep the question to itself.
    it.each([true, false])('keeps an unclaimed touch from the native Modal (withSwipe=%s)', (withSwipe) => {
      const { getByTestId } = render(<Harness withSwipe={withSwipe} />);
      const stopPropagation = jest.fn();
      const still = {
        nativeEvent: {},
        stopPropagation,
        touchHistory: { numberActiveTouches: 1, indexOfSingleActiveTouch: 0, mostRecentTimeStamp: 1, touchBank: [] },
      };
      expect(getByTestId('panel').props.onStartShouldSetResponder(still)).toBe(false);
      expect(getByTestId('panel').props.onMoveShouldSetResponder(still)).toBe(false);
      expect(stopPropagation).toHaveBeenCalledTimes(2);
    });
  });

  describe('close guard', () => {
    it('runs onBeforeClose before every user-initiated close, with the reason', () => {
      const onClose = jest.fn();
      const onBeforeClose = jest.fn(() => false);
      const { getByTestId } = render(<Harness onClose={onClose} onBeforeClose={onBeforeClose} />);

      fireEvent.press(getByTestId('drawer-close-btn'));
      fireEvent.press(getByTestId('drawer-backdrop', HIDDEN));
      act(() => {
        handleBackPress();
      });
      dragHorizontally(getByTestId('panel'), 300);

      expect(onBeforeClose.mock.calls.map((call: unknown[]) => call[0])).toEqual(['close-button', 'backdrop-press', 'back-button', 'swipe']);
      expect(onClose).not.toHaveBeenCalled();
      // The refused swipe left the panel at rest.
      expect(transformOf(getByTestId('panel')).translateX).toBe(0);
    });

    it('waits for an async guard and ignores attempts meanwhile', async () => {
      const onClose = jest.fn();
      let resolve: (allowed: boolean) => void = () => {};
      const onBeforeClose = jest.fn(() => new Promise<boolean>((r) => { resolve = r; }));
      const { getByTestId } = render(<Harness onClose={onClose} onBeforeClose={onBeforeClose} />);

      fireEvent.press(getByTestId('drawer-close-btn'));
      fireEvent.press(getByTestId('drawer-backdrop', HIDDEN));
      expect(onBeforeClose).toHaveBeenCalledTimes(1);
      expect(onClose).not.toHaveBeenCalled();

      resolve(true);
      await flush();
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    it('honours useDialogCloseGuard from a descendant', () => {
      const onClose = jest.fn();
      let dirty = true;
      function Form() {
        useDialogCloseGuard(() => !dirty);
        return <RNText>Form</RNText>;
      }
      const { getByTestId } = render(<Harness onClose={onClose}><Form /></Harness>);
      fireEvent.press(getByTestId('drawer-close-btn'));
      expect(onClose).not.toHaveBeenCalled();
      dirty = false;
      fireEvent.press(getByTestId('drawer-close-btn'));
      expect(onClose).toHaveBeenCalledTimes(1);
    });
  });
});
