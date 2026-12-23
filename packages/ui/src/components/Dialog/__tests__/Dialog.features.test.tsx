import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { Dimensions, StyleSheet, Text as RNText, View } from 'react-native';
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

import { Dialog } from '../Dialog';
import { DialogProvider, useDialog } from '../DialogContext';
import { DialogRenderer } from '../DialogRenderer';
import { useDialogCloseGuard } from '../closeGuard';
import type { DialogCloseGuard } from '../closeGuard';
import { __resetLayerStackForTests, handleBackPress } from '../../../core/overlay/layerStack';

const HIDDEN = { includeHiddenElements: true };
const flat = (node: any) => StyleSheet.flatten(node.props.style) as Record<string, any>;
const transformOf = (node: any) => Object.assign({}, ...(flat(node).transform ?? [])) as Record<string, number>;

/** Drives the PanResponder handlers on `node` through one vertical drag. */
function dragVertically(node: any, dy: number, { ms = 200 } = {}) {
  const event = (y: number, previousY: number, time: number) => ({
    nativeEvent: {},
    touchHistory: {
      numberActiveTouches: 1,
      indexOfSingleActiveTouch: 0,
      mostRecentTimeStamp: time,
      touchBank: [{
        touchActive: true,
        startPageX: 100, startPageY: 300, startTimeStamp: 1000,
        currentPageX: 100, currentPageY: y, currentTimeStamp: time,
        previousPageX: 100, previousPageY: previousY, previousTimeStamp: time - 1,
      }],
    },
  });
  const nudge = 300 + Math.sign(dy) * 10;
  const end = nudge + dy;
  act(() => {
    node.props.onStartShouldSetResponderCapture({ ...event(300, 300, 1000), nativeEvent: { touches: [{}] } });
    expect(node.props.onMoveShouldSetResponderCapture(event(nudge, 300, 1010))).toBe(true);
    node.props.onResponderGrant(event(nudge, 300, 1010));
    node.props.onResponderMove(event(end, nudge, 1010 + ms));
    node.props.onResponderRelease(event(end, end, 1010 + ms));
  });
}

const flush = () => act(async () => {
  await Promise.resolve();
  await Promise.resolve();
  await Promise.resolve();
});

beforeEach(() => __resetLayerStackForTests());

function renderDialog(props: Partial<React.ComponentProps<typeof Dialog>> = {}, children: React.ReactNode = <RNText>Dialog body</RNText>) {
  return render(
    <Dialog opened title="Settings" transitionDuration={0} onClose={jest.fn()} {...props}>
      {children}
    </Dialog>
  );
}

describe('Dialog close guard', () => {
  it('keeps the dialog open when onBeforeClose returns false, and names the reason', () => {
    const onClose = jest.fn();
    const onBeforeClose = jest.fn(() => false);
    const { getByTestId } = renderDialog({ onClose, onBeforeClose });

    fireEvent.press(getByTestId('dialog-close-btn'));
    fireEvent.press(getByTestId('dialog-backdrop', HIDDEN));
    act(() => {
      expect(handleBackPress()).toBe(true);
    });

    expect(onBeforeClose.mock.calls.map((call: unknown[]) => call[0])).toEqual(['close-button', 'backdrop-press', 'back-button']);
    expect(onClose).not.toHaveBeenCalled();
  });

  it('closes when the guard allows it', () => {
    const onClose = jest.fn();
    const { getByTestId } = renderDialog({ onClose, onBeforeClose: () => true });
    fireEvent.press(getByTestId('dialog-close-btn'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('ignores further close attempts while an async guard is pending, then closes', async () => {
    const onClose = jest.fn();
    let resolve: (allowed: boolean) => void = () => {};
    const onBeforeClose = jest.fn(() => new Promise<boolean>((r) => { resolve = r; }));
    const { getByTestId } = renderDialog({ onClose, onBeforeClose });

    fireEvent.press(getByTestId('dialog-close-btn'));
    fireEvent.press(getByTestId('dialog-backdrop', HIDDEN));
    act(() => {
      handleBackPress();
    });
    expect(onBeforeClose).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();

    resolve(true);
    await flush();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('stays open when an async guard resolves false, and can be asked again', async () => {
    const onClose = jest.fn();
    const verdicts = [false, true];
    const onBeforeClose = jest.fn(() => Promise.resolve(verdicts.shift() as boolean));
    const { getByTestId } = renderDialog({ onClose, onBeforeClose });

    fireEvent.press(getByTestId('dialog-close-btn'));
    await flush();
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.press(getByTestId('dialog-close-btn'));
    await flush();
    expect(onBeforeClose).toHaveBeenCalledTimes(2);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('runs guards registered by descendants; every guard must allow', () => {
    const onClose = jest.fn();
    const own = jest.fn(() => true);
    let childAllows = false;
    const child = jest.fn(() => childAllows);
    function Form() {
      useDialogCloseGuard(child);
      return <RNText>Form</RNText>;
    }
    const { getByTestId } = renderDialog({ onClose, onBeforeClose: own }, <Form />);

    fireEvent.press(getByTestId('dialog-close-btn'));
    expect(own).toHaveBeenCalledWith('close-button');
    expect(child).toHaveBeenCalledWith('close-button');
    expect(onClose).not.toHaveBeenCalled();

    childAllows = true;
    fireEvent.press(getByTestId('dialog-close-btn'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('a null guard is switched off', () => {
    const onClose = jest.fn();
    function Form() {
      useDialogCloseGuard(null);
      return <RNText>Form</RNText>;
    }
    const { getByTestId } = renderDialog({ onClose }, <Form />);
    fireEvent.press(getByTestId('dialog-close-btn'));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('a refused swipe springs the bottom sheet back', () => {
    const onClose = jest.fn();
    const onBeforeClose = jest.fn(() => false);
    const { getByTestId } = renderDialog({ variant: 'bottomsheet', testID: 'sheet', onClose, onBeforeClose, transitionDuration: 300 });
    const spring = jest.spyOn(Reanimated, 'withSpring');
    try {
      dragVertically(getByTestId('sheet'), 500);
      expect(onBeforeClose).toHaveBeenCalledWith('swipe');
      expect(onClose).not.toHaveBeenCalled();
      expect(spring).toHaveBeenCalledWith(0, expect.any(Object));
      expect(transformOf(getByTestId('sheet')).translateY).toBe(0);
    } finally {
      spring.mockRestore();
    }
  });

  it('an allowed swipe dismisses the bottom sheet', () => {
    const onClose = jest.fn();
    const { getByTestId } = renderDialog({ variant: 'bottomsheet', testID: 'sheet', onClose, onBeforeClose: () => true });
    dragVertically(getByTestId('sheet'), 500);
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  describe('bottom sheet touches on native', () => {
    const sheetProps = { variant: 'bottomsheet' as const, testID: 'sheet', onClose: () => {} };
    const moveClaim = (sheet: any, dy: number) => {
      const event = (y: number, previousY: number, time: number) => ({
        nativeEvent: { touches: [{}] },
        stopPropagation: jest.fn(),
        touchHistory: {
          numberActiveTouches: 1,
          indexOfSingleActiveTouch: 0,
          mostRecentTimeStamp: time,
          touchBank: [{
            touchActive: true,
            startPageX: 100, startPageY: 300, startTimeStamp: 1000,
            currentPageX: 100, currentPageY: y, currentTimeStamp: time,
            previousPageX: 100, previousPageY: previousY, previousTimeStamp: time - 1,
          }],
        },
      });
      sheet.props.onStartShouldSetResponderCapture(event(300, 300, 1000));
      const move = event(300 + dy, 300, 1010);
      sheet.props.onMoveShouldSetResponderCapture(move);
      return { claimed: sheet.props.onMoveShouldSetResponder(move), stopped: move.stopPropagation.mock.calls.length > 0 };
    };

    it('keeps an unclaimed touch from the native Modal', () => {
      const { getByTestId } = renderDialog(sheetProps);
      const stopPropagation = jest.fn();
      expect(getByTestId('sheet').props.onStartShouldSetResponder({ nativeEvent: {}, stopPropagation })).toBe(false);
      expect(stopPropagation).toHaveBeenCalledTimes(1);
      expect(moveClaim(getByTestId('sheet'), -20)).toEqual({ claimed: false, stopped: true });
    });

    it('a scrolled body scrolls back, while a pull on the title still moves the sheet', () => {
      const { getByTestId, UNSAFE_root } = renderDialog({ ...sheetProps, title: 'Items' });
      const body = UNSAFE_root.find((node: any) => node.type === 'RCTScrollView');
      act(() => body.props.onScroll({ nativeEvent: { contentOffset: { x: 0, y: 120 } } }));
      act(() => body.props.onTouchStart());
      expect(moveClaim(getByTestId('sheet'), 20).claimed).toBe(false);
      act(() => body.props.onTouchEnd());
      expect(moveClaim(getByTestId('sheet'), 20).claimed).toBe(true);
    });
  });

  describe('through DialogProvider', () => {
    function setup(guard: DialogCloseGuard) {
      const api: { current: ReturnType<typeof useDialog> | null } = { current: null };
      function Grab() {
        api.current = useDialog();
        return null;
      }
      const utils = render(
        <DialogProvider>
          <Grab />
          <DialogRenderer />
        </DialogProvider>
      );
      let id = '';
      act(() => {
        id = api.current!.openDialog({ variant: 'modal', title: 'Edit', content: <RNText>Editing</RNText>, onBeforeClose: guard });
      });
      return { ...utils, api, id };
    }

    it('closeDialog(id) skips the guard', () => {
      const guard = jest.fn(() => false);
      const { api, id, queryByText } = setup(guard);
      expect(queryByText('Editing')).toBeTruthy();
      act(() => api.current!.closeDialog(id));
      expect(guard).not.toHaveBeenCalled();
      expect(queryByText('Editing')).toBeNull();
    });

    it('closeDialog(id, { guarded: true }) runs it, and a refusal leaves the dialog open and closable later', () => {
      let allow = false;
      const guard = jest.fn(() => allow);
      const { api, id, queryByText } = setup(guard);
      act(() => api.current!.closeDialog(id, { guarded: true }));
      expect(guard).toHaveBeenCalledWith('programmatic');
      expect(queryByText('Editing')).toBeTruthy();
      expect(api.current!.dialogs[0].isClosing).toBe(false);

      allow = true;
      act(() => api.current!.closeDialog(id, { guarded: true }));
      expect(queryByText('Editing')).toBeNull();
    });
  });
});

describe('Dialog footer', () => {
  const insideScroll = (node: any) => {
    for (let current = node.parent; current; current = current.parent) {
      if (current.type === 'RCTScrollView') return true;
    }
    return false;
  };

  it('pins the footer prop below a scrolling body', () => {
    const { getByTestId, getByText } = renderDialog({ footer: <RNText>Save</RNText> });
    expect(getByText('Save')).toBeTruthy();
    expect(insideScroll(getByTestId('dialog-footer'))).toBe(false);
    expect(insideScroll(getByText('Dialog body'))).toBe(true);
    expect(insideScroll(getByText('Settings'))).toBe(false);
  });

  it('lifts a Dialog.Footer child out of the body', () => {
    const { getByTestId, getByText } = renderDialog({}, (
      <>
        <RNText>Dialog body</RNText>
        <Dialog.Footer><RNText>Save</RNText></Dialog.Footer>
      </>
    ));
    const footer = getByTestId('dialog-footer');
    expect(insideScroll(footer)).toBe(false);
    expect(insideScroll(getByText('Save'))).toBe(false);
    expect(insideScroll(getByText('Dialog body'))).toBe(true);
  });

  it('stickyFooter={false} and stickyHeader={false} scroll them with the content', () => {
    const { getByTestId, getByText } = renderDialog({ footer: <RNText>Save</RNText>, stickyFooter: false, stickyHeader: false });
    expect(insideScroll(getByTestId('dialog-footer'))).toBe(true);
    expect(insideScroll(getByText('Settings'))).toBe(true);
  });

  it('a dialog without a footer is not wrapped in a scroll view', () => {
    const { getByText } = renderDialog();
    expect(insideScroll(getByText('Dialog body'))).toBe(false);
  });

  it('keeps the bottom safe-area inset under a bottom-sheet footer', () => {
    const { SafeAreaInsetsContext } = require('react-native-safe-area-context');
    const { getByTestId } = render(
      <SafeAreaInsetsContext.Provider value={{ top: 40, bottom: 34, left: 0, right: 0 }}>
        <Dialog opened variant="bottomsheet" testID="sheet" title="Settings" footer={<RNText>Save</RNText>} onClose={jest.fn()}>
          <RNText>Dialog body</RNText>
        </Dialog>
      </SafeAreaInsetsContext.Provider>
    );
    expect(flat(getByTestId('sheet')).paddingBottom).toBe(34);
  });
});

describe('Dialog fullScreenBelow', () => {
  const width = Dimensions.get('window').width;

  it('renders fullscreen while the viewport is narrower than the px width', () => {
    const { getByTestId } = renderDialog({ testID: 'panel', fullScreenBelow: width + 1 });
    expect(flat(getByTestId('panel'))).toMatchObject({ height: '100%', width: '100%', borderRadius: 0 });
  });

  it('keeps its variant at or above the width', () => {
    const { getByTestId } = renderDialog({ testID: 'panel', fullScreenBelow: width });
    expect(flat(getByTestId('panel')).height).toBeUndefined();
  });

  it('accepts a theme breakpoint name', () => {
    // The jest window is narrower than the default xl breakpoint (1200).
    expect(width).toBeLessThan(1200);
    const { getByTestId } = renderDialog({ testID: 'panel', variant: 'bottomsheet', fullScreenBelow: 'xl' });
    expect(flat(getByTestId('panel')).height).toBe('100%');
  });
});

describe('Dialog snap points', () => {
  const sheetProps = { variant: 'bottomsheet' as const, testID: 'sheet', h: 800, transitionDuration: 300 };

  it('is as tall as its tallest snap point and rests at the active one', () => {
    const { getByTestId } = renderDialog({ ...sheetProps, snapPoints: [0.25, 0.5, 1], defaultActiveSnapPoint: 1 });
    const sheet = getByTestId('sheet');
    expect(flat(sheet).height).toBe(800);
    expect(transformOf(sheet).translateY).toBe(400);
  });

  it('resolves px and percentage snap points', () => {
    const { getByTestId } = renderDialog({ ...sheetProps, snapPoints: [200, '75%'] });
    const sheet = getByTestId('sheet');
    expect(flat(sheet).height).toBe(600);
    expect(transformOf(sheet).translateY).toBe(400);
  });

  it('settles on the nearest snap point after a drag and reports it', () => {
    const onActiveSnapPointChange = jest.fn();
    const { getByTestId } = renderDialog({ ...sheetProps, snapPoints: [0.25, 0.5, 1], onActiveSnapPointChange });
    const sheet = getByTestId('sheet');
    expect(transformOf(sheet).translateY).toBe(600);

    // 220px up from the 200px snap point: nearest is 400px (index 1).
    dragVertically(sheet, -220, { ms: 2000 });
    expect(onActiveSnapPointChange).toHaveBeenLastCalledWith(1);
    expect(transformOf(getByTestId('sheet')).translateY).toBe(400);
  });

  it('a fast flick carries the sheet past the nearest snap point', () => {
    const onActiveSnapPointChange = jest.fn();
    const { getByTestId } = renderDialog({ ...sheetProps, snapPoints: [0.25, 0.5, 1], onActiveSnapPointChange });
    // Only 120px up, but released at ~2.4px/ms.
    dragVertically(getByTestId('sheet'), -120, { ms: 50 });
    expect(onActiveSnapPointChange).toHaveBeenLastCalledWith(2);
  });

  it('follows a controlled activeSnapPoint', () => {
    const { getByTestId, rerender } = renderDialog({ ...sheetProps, snapPoints: [0.5, 1], activeSnapPoint: 0 });
    expect(transformOf(getByTestId('sheet')).translateY).toBe(400);
    rerender(
      <Dialog opened title="Settings" onClose={jest.fn()} {...sheetProps} snapPoints={[0.5, 1]} activeSnapPoint={1}>
        <RNText>Dialog body</RNText>
      </Dialog>
    );
    expect(transformOf(getByTestId('sheet')).translateY).toBe(0);
  });

  it('dragging below the lowest snap point dismisses, through the close guard', () => {
    const onClose = jest.fn();
    let allow = false;
    const onBeforeClose = jest.fn(() => allow);
    const { getByTestId } = renderDialog({ ...sheetProps, snapPoints: [0.5, 1], onClose, onBeforeClose });

    dragVertically(getByTestId('sheet'), 300, { ms: 2000 });
    expect(onBeforeClose).toHaveBeenCalledWith('swipe');
    expect(onClose).not.toHaveBeenCalled();
    expect(transformOf(getByTestId('sheet')).translateY).toBe(400);

    allow = true;
    dragVertically(getByTestId('sheet'), 300, { ms: 2000 });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('a sheet that is not closable still moves between snap points but never dismisses', () => {
    const onClose = jest.fn();
    const onActiveSnapPointChange = jest.fn();
    const { getByTestId } = renderDialog({ ...sheetProps, snapPoints: [0.5, 1], closable: false, onClose, onActiveSnapPointChange });
    dragVertically(getByTestId('sheet'), 390, { ms: 2000 });
    expect(onClose).not.toHaveBeenCalled();
    dragVertically(getByTestId('sheet'), -390, { ms: 2000 });
    expect(onActiveSnapPointChange).toHaveBeenLastCalledWith(1);
  });

  it('only lets the body scroll at the tallest snap point', () => {
    const { UNSAFE_root, getByTestId } = renderDialog({ ...sheetProps, snapPoints: [0.5, 1] });
    const scroll = () => UNSAFE_root.find((node: any) => node.type === 'RCTScrollView');
    expect(scroll().props.scrollEnabled).toBe(false);
    dragVertically(getByTestId('sheet'), -390, { ms: 2000 });
    expect(scroll().props.scrollEnabled).toBe(true);
  });

  it('exposes the handle as an adjustable control that steps through the snap points', () => {
    const onActiveSnapPointChange = jest.fn();
    const { getByTestId } = renderDialog({ ...sheetProps, snapPoints: [1, 0.25, 0.5], defaultActiveSnapPoint: 1, onActiveSnapPointChange });
    const handle = getByTestId('dialog-sheet-handle');
    expect(handle.props.accessibilityLabel ?? handle.props['aria-label']).toBe('Resize sheet');
    expect(handle.props.role).toBe('slider');
    expect(handle.props).toMatchObject({ 'aria-valuemin': 0, 'aria-valuemax': 2, 'aria-valuenow': 0, 'aria-valuetext': '25%' });

    // Shortest first: 0.25 (index 1) → 0.5 (index 2) → 1 (index 0).
    act(() => handle.props.onAccessibilityAction({ nativeEvent: { actionName: 'increment' } }));
    expect(onActiveSnapPointChange).toHaveBeenLastCalledWith(2);
    act(() => getByTestId('dialog-sheet-handle').props.onAccessibilityAction({ nativeEvent: { actionName: 'increment' } }));
    expect(onActiveSnapPointChange).toHaveBeenLastCalledWith(0);
    expect(getByTestId('dialog-sheet-handle').props).toMatchObject({ 'aria-valuenow': 2, 'aria-valuetext': '100%' });
    act(() => getByTestId('dialog-sheet-handle').props.onAccessibilityAction({ nativeEvent: { actionName: 'decrement' } }));
    expect(onActiveSnapPointChange).toHaveBeenLastCalledWith(2);
  });

  it('withHandle={false} hides the handle; handlePosition="outside" moves it above the card', () => {
    const hidden = renderDialog({ ...sheetProps, snapPoints: [0.5, 1], withHandle: false });
    expect(hidden.queryByTestId('dialog-sheet-handle')).toBeNull();
    hidden.unmount();

    const { getByTestId } = renderDialog({ ...sheetProps, snapPoints: [0.5, 1], handlePosition: 'outside' });
    const card = getByTestId('sheet');
    const handle = getByTestId('dialog-sheet-handle');
    const within = (node: any, ancestor: any) => {
      for (let current = node.parent; current; current = current.parent) if (current === ancestor) return true;
      return false;
    };
    expect(within(handle, card)).toBe(false);
    // ...but still inside the element that is the (modal) dialog for screen readers.
    let dialog: any = handle.parent;
    while (dialog && dialog.props.role !== 'dialog') dialog = dialog.parent;
    expect(dialog).toBeTruthy();
    expect(within(card, dialog)).toBe(true);
    expect(card.props.role).toBeUndefined();
  });

  it('does not animate under reduced motion (transitionDuration 0)', () => {
    const spring = jest.spyOn(Reanimated, 'withSpring');
    const timing = jest.spyOn(Reanimated, 'withTiming');
    try {
      const { getByTestId } = renderDialog({ ...sheetProps, transitionDuration: 0, snapPoints: [0.5, 1] });
      dragVertically(getByTestId('sheet'), -390, { ms: 2000 });
      expect(transformOf(getByTestId('sheet')).translateY).toBe(0);
      expect(spring).not.toHaveBeenCalled();
      expect(timing).not.toHaveBeenCalled();
    } finally {
      spring.mockRestore();
      timing.mockRestore();
    }
  });
});

describe('Dialog stacking', () => {
  function Stack({ withStackTransform, maxStackDepth, count = 2 }: { withStackTransform?: boolean; maxStackDepth?: number; count?: number }) {
    return (
      <DialogProvider withStackTransform={withStackTransform} maxStackDepth={maxStackDepth}>
        <Opener count={count} />
        <DialogRenderer />
      </DialogProvider>
    );
  }
  const closes: Record<string, jest.Mock> = {};
  function Opener({ count }: { count: number }) {
    const { openDialog } = useDialog();
    React.useEffect(() => {
      for (let i = 1; i <= count; i += 1) {
        closes[`d${i}`] = jest.fn();
        openDialog({ id: `d${i}`, variant: 'modal', title: `Dialog ${i}`, content: <View testID={`content-${i}`} />, onClose: closes[`d${i}`] });
      }
    }, [count, openDialog]);
    return null;
  }
  const panels = (root: any) => root.findAll((node: any) => node.props?.role === 'dialog' && typeof node.type === 'string');

  it('renders only the topmost provider dialog by default', () => {
    const { queryByTestId } = render(<Stack />);
    expect(queryByTestId('content-1')).toBeNull();
    expect(queryByTestId('content-2')).toBeTruthy();
  });

  it('withStackTransform keeps earlier dialogs mounted, stepped back behind the top one', () => {
    const { queryByTestId, UNSAFE_root } = render(<Stack withStackTransform />);
    expect(queryByTestId('content-1')).toBeTruthy();
    expect(queryByTestId('content-2')).toBeTruthy();

    const [lower, top] = panels(UNSAFE_root);
    expect(transformOf(top)).toMatchObject({ scale: 1, translateY: -0 });
    expect(transformOf(lower).scale).toBeCloseTo(0.95);
    expect(transformOf(lower).translateY).toBeLessThan(0);
    expect(flat(lower).opacity).toBe(1);
  });

  it('hides dialogs deeper than maxStackDepth', () => {
    const { UNSAFE_root } = render(<Stack withStackTransform maxStackDepth={2} count={3} />);
    const [first, second, third] = panels(UNSAFE_root);
    expect(flat(first).opacity).toBe(0);
    expect(flat(second).opacity).toBe(1);
    expect(flat(third).opacity).toBe(1);
  });

  it('gives Android back to the topmost dialog only, then to the one below', () => {
    const { queryByTestId, UNSAFE_root } = render(<Stack withStackTransform />);
    act(() => {
      handleBackPress();
    });
    expect(closes.d2).toHaveBeenCalledTimes(1);
    expect(closes.d1).not.toHaveBeenCalled();
    expect(queryByTestId('content-2')).toBeNull();
    expect(queryByTestId('content-1')).toBeTruthy();
    expect(transformOf(panels(UNSAFE_root)[0]).scale).toBe(1);

    act(() => {
      handleBackPress();
    });
    expect(closes.d1).toHaveBeenCalledTimes(1);
  });

  it('nested Dialogs opt in with the withStackTransform prop', () => {
    const { UNSAFE_root } = render(
      <Dialog opened withStackTransform title="Outer" onClose={jest.fn()}>
        <Dialog opened withStackTransform title="Inner" onClose={jest.fn()}>
          <RNText>Inner body</RNText>
        </Dialog>
      </Dialog>
    );
    const [outer, inner] = panels(UNSAFE_root);
    expect(transformOf(outer).scale).toBeCloseTo(0.95);
    expect(transformOf(inner).scale).toBe(1);
  });

  it('leaves stacked dialogs untransformed without the opt-in', () => {
    const { UNSAFE_root } = render(
      <Dialog opened title="Outer" onClose={jest.fn()}>
        <Dialog opened title="Inner" onClose={jest.fn()}>
          <RNText>Inner body</RNText>
        </Dialog>
      </Dialog>
    );
    const [outer] = panels(UNSAFE_root);
    expect(flat(outer).transform).toEqual([{ scale: 1 }]);
  });
});
