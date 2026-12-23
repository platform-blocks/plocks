/**
 * ToastProvider — the queue lifecycle behind a multi-toast stack: when a toast
 * leaves, when it is actually removed, and what a crowded stack does with the
 * toasts it can no longer show.
 */

import React from 'react';
import { render, act, fireEvent, screen } from '@testing-library/react-native';
import { Button } from 'react-native';

// The shared mock (src/__test-utils__/reanimatedMock.ts), except that animations
// never report completion: these tests exercise the path where the `onExited`
// handshake does not arrive.
jest.mock('react-native-reanimated', () => ({
  ...require('../../../__test-utils__/reanimatedMock'),
  __esModule: true,
  withTiming: (value: unknown) => value,
  withSpring: (value: unknown) => value,
}));

const mockNotifySuccess = jest.fn();
jest.mock('../../../hooks/useHaptics', () => ({
  useHaptics: () => ({
    notifySuccess: () => mockNotifySuccess(),
    notifyWarning: jest.fn(),
    notifyError: jest.fn(),
  }),
}));

jest.mock('../../Icon', () => ({
  Icon: ({ name, testID }: any) => {
    const MockIcon = require('react-native').View;
    return <MockIcon testID={testID || `icon-${name}`} />;
  },
}));

jest.mock('../../../core/theme/ThemeProvider', () => ({
  useTheme: () => ({
    colors: {
      primary: { 5: '#0066CC' },
      secondary: { 5: '#6B7280' },
      success: { 5: '#10B981' },
      warning: { 5: '#F59E0B' },
      error: { 5: '#EF4444' },
      gray: { 5: '#6B7280' },
    },
    text: { primary: '#111827', secondary: '#6B7280', muted: '#9CA3AF' },
    spacing: { xs: 4, sm: 8, md: 12, lg: 16, xl: 20 },
    radius: { sm: 4, md: 8, lg: 12, xl: 16 },
  }),
}));

import { ToastProvider, toasts, useOptionalToast, useToast, type ToastOptions } from '../ToastProvider';

/** Fires `show` with the given options and nothing else. */
function Trigger({ options, label = 'show' }: { options: ToastOptions; label?: string }) {
  const toast = useToast();
  return <Button title={label} onPress={() => toast.show(options)} />;
}

const renderWithProvider = (
  ui: React.ReactNode,
  providerProps: React.ComponentProps<typeof ToastProvider> extends infer P
    ? Partial<Omit<P, 'children'>>
    : never = {},
) =>
  render(<ToastProvider {...(providerProps as any)}>{ui}</ToastProvider>);

const press = (label: string) => act(() => { fireEvent.press(screen.getByText(label)); });
const advance = (ms: number) => act(() => { jest.advanceTimersByTime(ms); });

beforeEach(() => {
  jest.useFakeTimers();
  mockNotifySuccess.mockClear();
});

afterEach(() => {
  jest.runOnlyPendingTimers();
  jest.useRealTimers();
});

describe('ToastProvider lifecycle', () => {
  it('shows a toast and auto-hides it once its time is up', () => {
    renderWithProvider(<Trigger options={{ title: 'Saved', autoHide: 1000 }} />);

    press('show');
    expect(screen.getByText('Saved')).toBeTruthy();

    // The toast is still mounted the moment it starts leaving — that is what
    // gives it something to animate out of.
    advance(1000);
    expect(screen.queryByText('Saved')).toBeTruthy();

    // ...and it is gone once the exit has had time to play.
    advance(600);
    expect(screen.queryByText('Saved')).toBeNull();
  });

  it('keeps a persistent toast on screen indefinitely', () => {
    renderWithProvider(<Trigger options={{ title: 'Needs you', persistent: true }} />);

    press('show');
    advance(30_000);
    expect(screen.queryByText('Needs you')).toBeTruthy();
  });

  it('respects a per-toast autoHide over the provider default', () => {
    renderWithProvider(
      <Trigger options={{ title: 'Quick', autoHide: 500 }} />,
      { autoHide: 10_000 }
    );

    press('show');
    // Advanced in two steps because the removal is armed by an effect that runs
    // after the hide re-render, not from inside the same timer flush.
    advance(500);
    advance(600);
    expect(screen.queryByText('Quick')).toBeNull();
  });

  it('lets an over-limit toast animate out instead of deleting it', () => {
    renderWithProvider(
      <>
        <Trigger options={{ title: 'First', persistent: true }} label="first" />
        <Trigger options={{ title: 'Second', persistent: true }} label="second" />
      </>,
      { limit: 1 }
    );

    press('first');
    press('second');

    // Both are mounted: the retired toast is leaving, not gone.
    expect(screen.queryByText('First')).toBeTruthy();
    expect(screen.queryByText('Second')).toBeTruthy();

    advance(600);
    expect(screen.queryByText('First')).toBeNull();
    expect(screen.queryByText('Second')).toBeTruthy();
  });

  it('does not count leaving toasts against the limit', () => {
    renderWithProvider(
      <>
        <Trigger options={{ title: 'One', persistent: true }} label="one" />
        <Trigger options={{ title: 'Two', persistent: true }} label="two" />
      </>,
      { limit: 2 }
    );

    press('one');
    press('two');
    advance(600);

    expect(screen.queryByText('One')).toBeTruthy();
    expect(screen.queryByText('Two')).toBeTruthy();
  });

  it('waits out a longer transitionDuration before unmounting', () => {
    renderWithProvider(
      <Trigger options={{ title: 'Slow', autoHide: 100, transitionDuration: 800 }} />
    );

    press('show');
    advance(100);
    // A fixed 300ms removal used to cut a long exit short mid-flight.
    advance(500);
    expect(screen.queryByText('Slow')).toBeTruthy();

    advance(600);
    expect(screen.queryByText('Slow')).toBeNull();
  });

  it('does not replay a toast\u2019s entrance when the stack changes around it', () => {
    renderWithProvider(
      <>
        <Trigger options={{ title: 'One', persistent: true }} label="one" />
        <Trigger options={{ title: 'Two', persistent: true }} label="two" />
      </>
    );

    press('one');
    mockNotifySuccess.mockClear();

    // The arrival haptic fires from the same effect as the entrance animation,
    // so it is a proxy for it: adding, hiding and removing other toasts used to
    // re-run that effect on every toast on screen, restarting their transitions
    // and their auto-hide timers on every single provider render.
    press('two');
    advance(600);
    expect(mockNotifySuccess).toHaveBeenCalledTimes(1);
  });

  it('un-pauses when the hovered toast is removed without a leave event', () => {
    function LeakTrigger() {
      const toast = useToast();
      const held = React.useRef('');
      return (
        <>
          <Button
            title="showA"
            onPress={() => { held.current = toast.show({ title: 'A', persistent: true, testID: 'toast-a' }); }}
          />
          <Button title="showB" onPress={() => toast.show({ title: 'B', autoHide: 1000 })} />
          <Button title="hideA" onPress={() => toast.hide(held.current)} />
        </>
      );
    }

    renderWithProvider(<LeakTrigger />);
    press('showA');
    press('showB');

    act(() => { fireEvent(screen.getByTestId('toast-a'), 'mouseEnter'); });
    advance(1500);
    expect(screen.queryByText('B')).toBeTruthy();

    // A goes away under the pointer, so it never fires a leave event. The stack
    // has to release the pause on its own or nothing ever auto-hides again.
    press('hideA');
    advance(600);
    advance(1000);
    advance(600);
    expect(screen.queryByText('B')).toBeNull();
  });

  it('pauses the countdown while the pointer rests on the stack', () => {
    renderWithProvider(
      <Trigger options={{ title: 'Read me', autoHide: 1000, testID: 'toast' }} />
    );

    press('show');
    advance(600);

    act(() => { fireEvent(screen.getByTestId('toast'), 'mouseEnter'); });
    advance(10_000);
    expect(screen.queryByText('Read me')).toBeTruthy();

    // Leaving resumes with the time that was left, not a fresh countdown.
    act(() => { fireEvent(screen.getByTestId('toast'), 'mouseLeave'); });
    advance(399);
    expect(screen.queryByText('Read me')).toBeTruthy();
    advance(1 + 600);
    expect(screen.queryByText('Read me')).toBeNull();
  });
});

describe('ToastProvider auto-close progress', () => {
  // The line is decorative and hidden from assistive tech, so queries opt in.
  const HIDDEN = { includeHiddenElements: true } as const;

  it('renders the progress line only when asked and only for a timed toast', () => {
    renderWithProvider(
      <>
        <Trigger options={{ title: 'Plain', autoHide: 1000, testID: 'plain' }} label="plain" />
        <Trigger options={{ title: 'Lined', autoHide: 1000, withAutoCloseProgress: true, testID: 'lined' }} label="lined" />
        <Trigger options={{ title: 'Stays', persistent: true, withAutoCloseProgress: true, testID: 'stays' }} label="stays" />
      </>
    );

    press('plain');
    press('lined');
    press('stays');
    expect(screen.queryByTestId('plain-progress', HIDDEN)).toBeNull();
    expect(screen.getByTestId('lined-progress', HIDDEN)).toBeTruthy();
    expect(screen.queryByTestId('stays-progress', HIDDEN)).toBeNull();
  });

  it('takes the provider default unless the toast decides for itself', () => {
    renderWithProvider(
      <>
        <Trigger options={{ title: 'Default', autoHide: 1000, testID: 'default' }} label="default" />
        <Trigger options={{ title: 'Opt out', autoHide: 1000, withAutoCloseProgress: false, testID: 'optout' }} label="optout" />
      </>,
      { withAutoCloseProgress: true }
    );

    press('default');
    press('optout');
    expect(screen.getByTestId('default-progress', HIDDEN)).toBeTruthy();
    expect(screen.queryByTestId('optout-progress', HIDDEN)).toBeNull();
  });
});

describe('ToastProvider stacked layout', () => {
  const slotStyle = (testID: string) => {
    const style = screen.getByTestId(`${testID}-slot`).props.style;
    return Object.assign({}, ...(Array.isArray(style) ? style.flat(Infinity) : [style]).filter(Boolean));
  };

  it('tucks older toasts behind the newest and expands on press', () => {
    renderWithProvider(
      <>
        <Trigger options={{ title: 'Old', persistent: true, testID: 'old' }} label="old" />
        <Trigger options={{ title: 'New', persistent: true, testID: 'new' }} label="new" />
      </>,
      { layout: 'stacked' }
    );

    press('old');
    // A lone toast is just a toast.
    expect(slotStyle('old').overflow).toBeUndefined();

    press('new');
    expect(screen.getByText('Old')).toBeTruthy();
    expect(screen.getByText('New')).toBeTruthy();
    // The older toast is clipped to the front one's height and sits behind it.
    expect(slotStyle('old').overflow).toBe('hidden');
    expect(slotStyle('old').height).toEqual(expect.any(Number));
    expect(slotStyle('new').overflow).toBeUndefined();

    // Pressing the deck (anywhere no toast control claims) opens the list...
    act(() => { fireEvent.press(screen.getByTestId('old-slot')); });
    expect(slotStyle('old').overflow).toBeUndefined();

    // ...and pressing again puts it away.
    act(() => { fireEvent.press(screen.getByTestId('old-slot')); });
    expect(slotStyle('old').overflow).toBe('hidden');
  });

  it('lists every toast when the layout is the default', () => {
    renderWithProvider(
      <>
        <Trigger options={{ title: 'Old', persistent: true, testID: 'old' }} label="old" />
        <Trigger options={{ title: 'New', persistent: true, testID: 'new' }} label="new" />
      </>
    );
    press('old');
    press('new');
    expect(slotStyle('old').overflow).toBeUndefined();
  });
});

describe('ToastProvider queue API', () => {
  function GroupTrigger() {
    const toast = useToast();
    return (
      <>
        <Button
          title="batch"
          onPress={() => toast.batch([
            { title: 'Batch A', groupId: 'g', persistent: true },
            { title: 'Batch B', groupId: 'g', persistent: true },
          ])}
        />
        <Button title="hideGroup" onPress={() => toast.hideGroup('g')} />
        <Button title="hideAll" onPress={() => toast.hideAll()} />
      </>
    );
  }

  it('hides a group together and removes it when the exit lands', () => {
    renderWithProvider(<GroupTrigger />);

    press('batch');
    expect(screen.getByText('Batch A')).toBeTruthy();
    expect(screen.getByText('Batch B')).toBeTruthy();

    press('hideGroup');
    expect(screen.queryByText('Batch A')).toBeTruthy();

    advance(600);
    expect(screen.queryByText('Batch A')).toBeNull();
    expect(screen.queryByText('Batch B')).toBeNull();
  });

  it('hideAll clears every stack', () => {
    renderWithProvider(<GroupTrigger />);
    press('batch');
    press('hideAll');
    advance(600);
    expect(screen.queryByText('Batch A')).toBeNull();
  });
});

describe('toast.promise', () => {
  function PromiseTrigger({ promiseFactory }: { promiseFactory: () => Promise<string> }) {
    const toast = useToast();
    return (
      <Button
        title="run"
        onPress={() => {
          toast
            .promise(promiseFactory(), {
              pending: { message: 'Uploading…', testID: 'promise-toast' },
              success: (data) => `Done: ${data}`,
              error: () => 'Failed',
            })
            .catch(() => {});
        }}
      />
    );
  }

  it('settles the pending toast in place rather than swapping in a second one', async () => {
    let resolve: (value: string) => void = () => {};
    const promise = new Promise<string>(r => { resolve = r; });
    renderWithProvider(<PromiseTrigger promiseFactory={() => promise} />);

    press('run');
    expect(screen.getByText('Uploading…')).toBeTruthy();

    // A slow promise must not lose its pending toast to the default timeout.
    advance(10_000);
    expect(screen.getByText('Uploading…')).toBeTruthy();

    await act(async () => {
      resolve('ok');
      await promise;
    });

    expect(screen.queryByText('Uploading…')).toBeNull();
    expect(screen.getByText('Done: ok')).toBeTruthy();
    // One toast the whole way through.
    expect(screen.getAllByTestId('promise-toast')).toHaveLength(1);
  });

  it('starts the countdown again once the promise settles', async () => {
    let reject: (reason: any) => void = () => {};
    const promise = new Promise<string>((_, r) => { reject = r; });
    renderWithProvider(<PromiseTrigger promiseFactory={() => promise} />);

    press('run');
    await act(async () => {
      reject(new Error('nope'));
      await promise.catch(() => {});
    });

    expect(screen.getByText('Failed')).toBeTruthy();
    advance(4000);
    advance(600);
    expect(screen.queryByText('Failed')).toBeNull();
  });
});

describe('useOptionalToast', () => {
  it('is null without a ToastProvider (useToast falls back to the global queue)', () => {
    let optional: ReturnType<typeof useOptionalToast> | undefined;
    let fallback: ReturnType<typeof useToast> | undefined;
    function Probe() {
      optional = useOptionalToast();
      fallback = useToast();
      return null;
    }
    render(<Probe />);
    expect(optional).toBeNull();
    expect(fallback).toBe(toasts);
  });

  it("returns the provider's API inside a ToastProvider", () => {
    let optional: ReturnType<typeof useOptionalToast> | undefined;
    let api: ReturnType<typeof useToast> | undefined;
    function Probe() {
      optional = useOptionalToast();
      api = useToast();
      return null;
    }
    renderWithProvider(<Probe />);
    expect(optional).not.toBeNull();
    expect(optional).toBe(api);
    expect(optional).not.toBe(toasts);
  });
});

describe('nested ToastProviders', () => {
  it('lets the inner provider own its subtree: one toast, one stack', () => {
    let outerApi: ReturnType<typeof useOptionalToast> | undefined;
    let innerApi: ReturnType<typeof useOptionalToast> | undefined;
    function OuterProbe() {
      outerApi = useOptionalToast();
      return null;
    }
    function InnerProbe() {
      innerApi = useOptionalToast();
      return null;
    }
    render(
      <ToastProvider>
        <OuterProbe />
        <ToastProvider defaultPosition="bottom-center">
          <InnerProbe />
          <Trigger options={{ title: 'Once', persistent: true }} />
        </ToastProvider>
      </ToastProvider>
    );
    expect(innerApi).not.toBe(outerApi);

    press('show');
    expect(screen.getAllByText('Once')).toHaveLength(1);
  });

  it('routes the global `toasts` API to the innermost provider, and back when it unmounts', () => {
    function Shell({ inner }: { inner: boolean }) {
      return (
        <ToastProvider>
          {inner ? <ToastProvider><Probe /></ToastProvider> : <Probe />}
        </ToastProvider>
      );
    }
    let api: ReturnType<typeof useOptionalToast> | undefined;
    function Probe() {
      api = useOptionalToast();
      return null;
    }
    const view = render(<Shell inner />);
    const innerApi = api!;
    const showInner = jest.spyOn(innerApi, 'show');
    act(() => { toasts.show({ title: 'Global', persistent: true }); });
    expect(showInner).toHaveBeenCalledTimes(1);
    expect(screen.getAllByText('Global')).toHaveLength(1);

    view.rerender(<Shell inner={false} />);
    const outerApi = api!;
    expect(outerApi).not.toBe(innerApi);
    const showOuter = jest.spyOn(outerApi, 'show');
    act(() => { toasts.show({ title: 'Again', persistent: true }); });
    expect(showOuter).toHaveBeenCalledTimes(1);
    expect(screen.getAllByText('Again')).toHaveLength(1);
  });
});

describe('ToastProvider auto-close progress position', () => {
  const HIDDEN = { includeHiddenElements: true };
  const flat = (node: { props: { style?: unknown } }) => require('react-native').StyleSheet.flatten(node.props.style);

  it('draws the line along the bottom edge unless told otherwise', () => {
    renderWithProvider(
      <>
        <Trigger label="default" options={{ title: 'A', testID: 'a', autoHide: 5000, withAutoCloseProgress: true }} />
        <Trigger label="top" options={{ title: 'B', testID: 'b', autoHide: 5000, withAutoCloseProgress: true, autoCloseProgressPosition: 'top' }} />
      </>,
    );
    press('default');
    press('top');
    expect(flat(screen.getByTestId('a-progress', HIDDEN))).toMatchObject({ bottom: 0 });
    expect(flat(screen.getByTestId('a-progress', HIDDEN)).top).toBeUndefined();
    expect(flat(screen.getByTestId('b-progress', HIDDEN))).toMatchObject({ top: 0 });
    expect(flat(screen.getByTestId('b-progress', HIDDEN)).bottom).toBeUndefined();
  });

  it('takes the provider default, which a toast can override', () => {
    renderWithProvider(
      <>
        <Trigger label="inherits" options={{ title: 'A', testID: 'a', autoHide: 5000 }} />
        <Trigger label="overrides" options={{ title: 'B', testID: 'b', autoHide: 5000, autoCloseProgressPosition: 'bottom' }} />
      </>,
      { withAutoCloseProgress: true, autoCloseProgressPosition: 'top' },
    );
    press('inherits');
    press('overrides');
    expect(flat(screen.getByTestId('a-progress', HIDDEN))).toMatchObject({ top: 0 });
    expect(flat(screen.getByTestId('b-progress', HIDDEN))).toMatchObject({ bottom: 0 });
  });
});

describe('ToastProvider snackbar presentation', () => {
  const flat = (node: { props: { style?: unknown } }) => require('react-native').StyleSheet.flatten(node.props.style);
  /** Style of the stack container holding the toast with this testID. */
  const stackStyle = (testID: string) => {
    let node = screen.getByTestId(`${testID}-slot`).parent;
    while (node && flat(node)?.width !== 400) node = node.parent;
    return flat(node!);
  };

  it('shows an unchanged show() call as a single-line bar at the bottom centre', () => {
    renderWithProvider(
      <Trigger options={{ title: 'Saved', message: 'Draft stored', testID: 'snack', position: 'top-right' }} />,
      { presentation: 'snackbar' },
    );
    press('show');

    const line = screen.getByText(/Draft stored/);
    expect(line.props.numberOfLines).toBe(1);
    // The title leads the same line instead of sitting on its own.
    expect(screen.getByText(/Saved/)).toBeTruthy();
    // No close button unless asked for.
    expect(screen.queryByLabelText('Close notification')).toBeNull();

    expect(flat(screen.getByTestId('snack-slot'))).toMatchObject({ bottom: 0 });
    expect(stackStyle('snack').bottom).toBe(16);
    expect(stackStyle('snack').top).toBeUndefined();
  });

  it('sits above the bottom safe-area inset', () => {
    const { SafeAreaInsetsContext } = require('react-native-safe-area-context');
    render(
      <SafeAreaInsetsContext.Provider value={{ top: 47, bottom: 34, left: 0, right: 0 }}>
        <ToastProvider presentation="snackbar">
          <Trigger options={{ message: 'Saved', testID: 'snack' }} />
        </ToastProvider>
      </SafeAreaInsetsContext.Provider>,
    );
    press('show');
    expect(stackStyle('snack').bottom).toBe(16 + 34);
  });

  it('shows one at a time: a new snackbar replaces the current one', () => {
    renderWithProvider(
      <>
        <Trigger label="first" options={{ message: 'First', autoHide: 0 }} />
        <Trigger label="second" options={{ message: 'Second', autoHide: 0 }} />
      </>,
      { presentation: 'snackbar' },
    );
    press('first');
    press('second');
    // The first is on its way out (still mounted for its exit), then gone.
    advance(1000);
    expect(screen.queryByText('First')).toBeNull();
    expect(screen.getByText('Second')).toBeTruthy();
  });

  it('runs the action and dismisses', () => {
    const onPress = jest.fn();
    renderWithProvider(
      <Trigger options={{ message: 'Message archived', autoHide: 0, action: { label: 'Undo', onPress } }} />,
      { presentation: 'snackbar' },
    );
    press('show');
    act(() => { fireEvent.press(screen.getByLabelText('Undo')); });
    expect(onPress).toHaveBeenCalledTimes(1);
    advance(1000);
    expect(screen.queryByText('Message archived')).toBeNull();
  });

  it('can be chosen per call, without disturbing toasts', () => {
    renderWithProvider(
      <>
        <Trigger label="toast" options={{ title: 'Toast', autoHide: 0, position: 'bottom-center' }} />
        <Trigger label="snack" options={{ message: 'Snack', autoHide: 0, presentation: 'snackbar' }} />
        <Trigger label="snack2" options={{ message: 'Snack two', autoHide: 0, presentation: 'snackbar' }} />
      </>,
    );
    press('toast');
    press('snack');
    press('snack2');
    advance(1000);
    expect(screen.getByText('Toast')).toBeTruthy();
    expect(screen.getByLabelText('Close notification')).toBeTruthy();
    expect(screen.queryByText('Snack')).toBeNull();
    expect(screen.getByText('Snack two')).toBeTruthy();
  });

  it('lets a call opt back into a toast under a snackbar provider', () => {
    renderWithProvider(
      <Trigger options={{ title: 'Full toast', autoHide: 0, presentation: 'toast' }} />,
      { presentation: 'snackbar' },
    );
    press('show');
    expect(screen.getByLabelText('Close notification')).toBeTruthy();
  });

  it('shows an action on a regular toast too', () => {
    const onPress = jest.fn();
    renderWithProvider(<Trigger options={{ title: 'Deleted', autoHide: 0, action: { label: 'Undo', onPress } }} />);
    press('show');
    act(() => { fireEvent.press(screen.getByLabelText('Undo')); });
    expect(onPress).toHaveBeenCalledTimes(1);
    // A toast's action does not dismiss it.
    advance(1000);
    expect(screen.getByText('Deleted')).toBeTruthy();
  });
});
