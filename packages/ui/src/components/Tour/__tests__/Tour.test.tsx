import React from 'react';
import { Text as RNText } from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';
import { I18nProvider } from '../../../core/i18n/I18nContext';
import { resetWarnOnce } from '../../../core/utils/logger';
import { Tour } from '../Tour';
import * as registry from '../registry';
import type { TourStep } from '../types';
import { useTour } from '../useTour';

jest.mock('../registry', () => {
  const actual = jest.requireActual('../registry');
  return { ...actual, measureNode: jest.fn() };
});
const measureNode = registry.measureNode as jest.MockedFunction<typeof registry.measureNode>;

const steps: TourStep[] = [
  { id: 'intro', title: 'Welcome', content: 'Intro text' },
  { id: 'create', title: 'Create', content: ({ index, total }) => <RNText>{`fn ${index + 1}/${total}`}</RNText>, target: 'create' },
  { id: 'end', title: 'Done', content: 'Bye' },
];

const hidden = { includeHiddenElements: true };

const flush = async () => {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
};

beforeEach(() => {
  jest.useFakeTimers();
  // The layer root measures to the origin; a target measures to a real box.
  measureNode.mockImplementation(async (node) => (registry.getTourTarget('create')?.ref.current === node ? { x: 40, y: 100, width: 80, height: 30 } : { x: 0, y: 0, width: 400, height: 800 }));
});
afterEach(() => {
  jest.useRealTimers();
  measureNode.mockReset();
});

describe('Tour', () => {
  it('renders nothing while closed', () => {
    const view = render(<Tour steps={steps} withinPortal={false} />);
    expect(view.queryByTestId('tour-card')).toBeNull();
  });

  it('walks through the steps with the card buttons', () => {
    const onFinish = jest.fn();
    const onStepChange = jest.fn();
    const view = render(<Tour steps={steps} defaultOpened onFinish={onFinish} onStepChange={onStepChange} withinPortal={false} />);
    expect(view.getByText('Welcome')).toBeTruthy();
    expect(view.getByText('1 of 3')).toBeTruthy();
    expect(view.queryByText('Back')).toBeNull();
    fireEvent.press(view.getByText('Next'));
    expect(onStepChange).toHaveBeenLastCalledWith(1, steps[1]);
    expect(view.getByText('fn 2/3')).toBeTruthy();
    fireEvent.press(view.getByText('Back'));
    expect(view.getByText('Intro text')).toBeTruthy();
    fireEvent.press(view.getByText('Next'));
    fireEvent.press(view.getByText('Next'));
    expect(view.queryByText('Skip')).toBeNull();
    fireEvent.press(view.getByText('Finish'));
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(view.queryByTestId('tour-card')).toBeNull();
  });

  it('skips from the Skip and close buttons', () => {
    const onSkip = jest.fn();
    const view = render(<Tour steps={steps} defaultOpened onSkip={onSkip} withinPortal={false} />);
    fireEvent.press(view.getByText('Skip'));
    expect(onSkip).toHaveBeenCalledWith(steps[0], 0);
    expect(view.queryByTestId('tour-card')).toBeNull();
  });

  it('only closes from the scrim when closeOnScrimPress is set', () => {
    const onClose = jest.fn();
    const onSkip = jest.fn();
    const view = render(<Tour steps={steps} defaultOpened onClose={onClose} onSkip={onSkip} withinPortal={false} />);
    fireEvent.press(view.getByTestId('tour-blocker-all', hidden));
    expect(onClose).not.toHaveBeenCalled();
    view.rerender(<Tour steps={steps} defaultOpened onClose={onClose} onSkip={onSkip} closeOnScrimPress withinPortal={false} />);
    fireEvent.press(view.getByTestId('tour-blocker-all', hidden));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledWith('backdrop-press', steps[0], 0);
    expect(onSkip).not.toHaveBeenCalled();
    expect(view.queryByTestId('tour-card')).toBeNull();
  });

  it('reports each way of closing with its own reason', () => {
    const calls = { onClose: jest.fn(), onSkip: jest.fn(), onFinish: jest.fn() };
    const open = (defaultStep = 0) => {
      Object.values(calls).forEach((mock) => mock.mockClear());
      return render(<Tour steps={steps} defaultOpened defaultStep={defaultStep} {...calls} withinPortal={false} />);
    };

    fireEvent.press(open().getByText('Skip'));
    expect(calls.onClose).toHaveBeenCalledWith('skip', steps[0], 0);
    expect(calls.onSkip).toHaveBeenCalledWith(steps[0], 0);
    expect(calls.onFinish).not.toHaveBeenCalled();

    fireEvent.press(open(1).getByTestId('tour-close'));
    expect(calls.onClose).toHaveBeenCalledWith('close-button', steps[1], 1);
    expect(calls.onSkip).not.toHaveBeenCalled();
    expect(calls.onFinish).not.toHaveBeenCalled();

    fireEvent.press(open(2).getByText('Finish'));
    expect(calls.onClose).toHaveBeenCalledWith('finish', steps[2], 2);
    expect(calls.onFinish).toHaveBeenCalledTimes(1);
    expect(calls.onSkip).not.toHaveBeenCalled();
    expect(calls.onClose).toHaveBeenCalledTimes(1);
  });

  it('closes from a custom card with a reason of its choosing', () => {
    const onClose = jest.fn();
    const view = render(
      <Tour steps={steps} defaultOpened onClose={onClose} withinPortal={false} renderCard={({ close }) => <RNText onPress={() => close()}>later</RNText>} />
    );
    fireEvent.press(view.getByText('later'));
    expect(onClose).toHaveBeenCalledWith('programmatic', steps[0], 0);
  });

  it('translates its built-in labels, and explicit labels still win', () => {
    const fr = { 'plocks.next': 'Suivant', 'plocks.skip': 'Passer', 'plocks.step_of': '{{current}} sur {{total}}', 'plocks.close': 'Fermer' };
    const view = render(
      <I18nProvider initial={{ locale: 'fr', resources: { fr: { translation: fr } } }}>
        <Tour steps={steps} defaultOpened withinPortal={false} labels={{ skip: 'Plus tard' }} />
      </I18nProvider>
    );
    expect(view.getByText('Suivant')).toBeTruthy();
    expect(view.getByText('1 sur 3')).toBeTruthy();
    expect(view.getByLabelText('Fermer')).toBeTruthy();
    expect(view.getByText('Plus tard')).toBeTruthy();
    expect(view.queryByText('Passer')).toBeNull();
  });

  it('cuts a spotlight around a registered target', async () => {
    const view = render(
      <>
        <Tour.Target id="create"><RNText>Create button</RNText></Tour.Target>
        <Tour steps={steps} defaultOpened defaultStep={1} withinPortal={false} spotlightPadding={10} />
      </>
    );
    expect(registry.getTourTarget('create')).toBeDefined();
    await flush();
    expect(view.getByTestId('tour-spotlight')).toBeTruthy();
    // Blockers frame the padded rect (30..130 x 90..140) and cover the cut-out itself.
    expect(view.getByTestId('tour-blocker-top', hidden).props.style).toEqual(expect.arrayContaining([expect.objectContaining({ height: 90 })]));
    expect(view.getByTestId('tour-blocker-left', hidden).props.style).toEqual(expect.arrayContaining([expect.objectContaining({ width: 30, top: 90, height: 50 })]));
    expect(view.getByTestId('tour-blocker-target', hidden)).toBeTruthy();
  });

  it('leaves the cut-out open to presses with allowTargetInteraction', async () => {
    const open: TourStep[] = [{ id: 'create', content: 'Tap it', target: 'create', allowTargetInteraction: true }];
    const view = render(
      <>
        <Tour.Target id="create"><RNText>Create button</RNText></Tour.Target>
        <Tour steps={open} defaultOpened withinPortal={false} />
      </>
    );
    await flush();
    expect(view.getByTestId('tour-blocker-top', hidden)).toBeTruthy();
    expect(view.queryByTestId('tour-blocker-target', hidden)).toBeNull();
  });

  it('falls back to a centered card when the target never mounts', () => {
    const onTargetMissing = jest.fn();
    const view = render(<Tour steps={steps} defaultOpened defaultStep={1} onTargetMissing={onTargetMissing} targetTimeout={300} withinPortal={false} />);
    expect(view.getByTestId('tour-card').props.style).toEqual(expect.arrayContaining([expect.objectContaining({ opacity: 0 })]));
    act(() => { jest.advanceTimersByTime(299); });
    expect(onTargetMissing).not.toHaveBeenCalled();
    act(() => { jest.advanceTimersByTime(1); });
    expect(onTargetMissing).toHaveBeenCalledTimes(1);
    expect(onTargetMissing).toHaveBeenCalledWith(steps[1], 1);
    expect(view.queryByTestId('tour-spotlight')).toBeNull();
    expect(view.getByTestId('tour-blocker-all', hidden)).toBeTruthy();
    expect(view.getByTestId('tour-card').props.style).toEqual(expect.arrayContaining([expect.objectContaining({ opacity: 1 })]));
  });

  it('picks up a target that mounts before the timeout', async () => {
    const onTargetMissing = jest.fn();
    const ui = (withTarget: boolean) => (
      <>
        {withTarget && <Tour.Target id="create"><RNText>Create button</RNText></Tour.Target>}
        <Tour steps={steps} defaultOpened defaultStep={1} onTargetMissing={onTargetMissing} withinPortal={false} />
      </>
    );
    const view = render(ui(false));
    act(() => { jest.advanceTimersByTime(200); });
    view.rerender(ui(true));
    await flush();
    act(() => { jest.advanceTimersByTime(1000); });
    await flush();
    expect(onTargetMissing).not.toHaveBeenCalled();
    expect(view.getByTestId('tour-spotlight')).toBeTruthy();
  });

  it('follows a target that moves on the next frame, without a timer', async () => {
    let rect = { x: 40, y: 100, width: 80, height: 30 };
    measureNode.mockImplementation(async (node) => (registry.getTourTarget('create')?.ref.current === node ? rect : { x: 0, y: 0, width: 400, height: 800 }));
    const view = render(
      <>
        <Tour.Target id="create"><RNText>Create button</RNText></Tour.Target>
        <Tour steps={steps} defaultOpened defaultStep={1} withinPortal={false} spotlightPadding={0} />
      </>
    );
    await flush();
    const top = () => Object.assign({}, ...[view.getByTestId('tour-blocker-top', hidden).props.style].flat(Infinity).filter(Boolean)).height as number;
    expect(top()).toBe(100);
    // Let the target come to rest, so nothing is measuring any more.
    for (let frame = 0; frame < 40; frame += 1) {
      act(() => { jest.advanceTimersByTime(16); });
      await flush();
    }
    expect(jest.getTimerCount()).toBe(1); // only the target timeout is left
    const settled = measureNode.mock.calls.length;
    act(() => { jest.advanceTimersByTime(250); });
    await flush();
    expect(measureNode.mock.calls.length).toBe(settled);

    rect = { ...rect, y: 60 };
    act(() => { Tour.remeasure(); });
    act(() => { jest.advanceTimersByTime(16); });
    await flush();
    expect(top()).toBe(60);
  });

  it('keeps following a target that is still moving', async () => {
    let y = 100;
    measureNode.mockImplementation(async (node) => (registry.getTourTarget('create')?.ref.current === node ? { x: 40, y: (y -= 5), width: 80, height: 30 } : { x: 0, y: 0, width: 400, height: 800 }));
    const view = render(
      <>
        <Tour.Target id="create"><RNText>Create button</RNText></Tour.Target>
        <Tour steps={steps} defaultOpened defaultStep={1} withinPortal={false} spotlightPadding={0} />
      </>
    );
    const top = () => Object.assign({}, ...[view.getByTestId('tour-blocker-top', hidden).props.style].flat(Infinity).filter(Boolean)).height as number;
    await flush();
    expect(top()).toBe(95);
    // No signal at all: each frame re-reads the target for as long as it moves.
    for (let frame = 0; frame < 3; frame += 1) {
      act(() => { jest.advanceTimersByTime(16); });
      await flush();
    }
    expect(top()).toBe(80);
  });

  it('stops measuring when the tour closes', async () => {
    const view = render(
      <>
        <Tour.Target id="create"><RNText>Create button</RNText></Tour.Target>
        <Tour steps={steps} defaultOpened defaultStep={1} withinPortal={false} />
      </>
    );
    await flush();
    fireEvent.press(view.getByTestId('tour-close'));
    expect(view.queryByTestId('tour-card')).toBeNull();
    const calls = measureNode.mock.calls.length;
    act(() => { Tour.remeasure(); });
    act(() => { jest.advanceTimersByTime(1000); });
    await flush();
    expect(measureNode.mock.calls.length).toBe(calls);
  });

  it('renders a custom card with the step context', () => {
    const view = render(
      <Tour
        steps={steps}
        defaultOpened
        withinPortal={false}
        renderCard={({ title, index, total, next }) => <RNText onPress={next}>{`${String(title)} ${index + 1}/${total}`}</RNText>}
      />
    );
    fireEvent.press(view.getByText('Welcome 1/3'));
    expect(view.getByText('Create 2/3')).toBeTruthy();
    expect(view.queryByText('Next')).toBeNull();
  });

  it('uses custom labels', () => {
    const view = render(<Tour steps={steps} defaultOpened withinPortal={false} labels={{ next: 'Weiter', counter: (current, total) => `${current}/${total}` }} />);
    expect(view.getByText('Weiter')).toBeTruthy();
    expect(view.getByText('1/3')).toBeTruthy();
  });
});

describe('Tour target scoping', () => {
  const stepsFor = (id: string): TourStep[] => [{ id, content: id, target: 'action' }];

  it('resolves the same target id separately for two tours', async () => {
    const nodes: Record<string, unknown> = {};
    measureNode.mockImplementation(async (node) => {
      if (node === nodes.a) return { x: 10, y: 100, width: 50, height: 20 };
      if (node === nodes.b) return { x: 10, y: 300, width: 50, height: 20 };
      return { x: 0, y: 0, width: 400, height: 800 };
    });
    function Screen() {
      const b = useTour({ id: 'tour-b', steps: stepsFor('b'), defaultOpened: true });
      return (
        <>
          <Tour steps={stepsFor('a')} defaultOpened withinPortal={false} spotlightPadding={0} testID="overlay-a">
            <Tour.Target id="action" ref={(node) => { nodes.a = node; }}><RNText>A</RNText></Tour.Target>
          </Tour>
          {/* Mounted last, and outside tour B's tree: bound to it by the prop. */}
          <Tour.Target id="action" tour={b} ref={(node) => { nodes.b = node; }}><RNText>B</RNText></Tour.Target>
          <Tour controller={b} withinPortal={false} spotlightPadding={0} testID="overlay-b" />
        </>
      );
    }
    const view = render(<Screen />);
    await flush();
    const heights = view.getAllByTestId('tour-blocker-top', hidden).map((node) => Object.assign({}, ...[node.props.style].flat(Infinity).filter(Boolean)).height);
    expect(heights).toEqual([100, 300]);
    // Neither is visible to a tour that owns no target under the id.
    expect(registry.getTourTarget('action')).toBeUndefined();
    expect(registry.getTourTarget('action', 'someone-else')).toBeUndefined();
    expect(registry.getTourTarget('action', 'tour-b')?.ref.current).toBe(nodes.b);
  });

  it('prefers its own target to a shared one, and falls back to the shared one', () => {
    const view = render(
      <>
        <Tour.Target id="shared" testID="shared"><RNText>shared</RNText></Tour.Target>
        <Tour.Target id="shared" tour="mine" testID="own"><RNText>own</RNText></Tour.Target>
      </>
    );
    const node = (testID: string) => view.getByTestId(testID);
    expect((registry.getTourTarget('shared', 'mine')?.ref.current as { props: { testID: string } }).props.testID).toBe(node('own').props.testID);
    expect((registry.getTourTarget('shared', 'other')?.ref.current as { props: { testID: string } }).props.testID).toBe('shared');
    expect((registry.getTourTarget('shared')?.ref.current as { props: { testID: string } }).props.testID).toBe('shared');
  });

  it('lets a target inside a Tour opt out of it with tour={null}', () => {
    render(
      <Tour id="outer" steps={[]} withinPortal={false}>
        <Tour.Target id="inside"><RNText>inside</RNText></Tour.Target>
        <Tour.Target id="open" tour={null}><RNText>open</RNText></Tour.Target>
      </Tour>
    );
    expect(registry.getTourTarget('inside')).toBeUndefined();
    expect(registry.getTourTarget('inside', 'outer')).toBeDefined();
    expect(registry.getTourTarget('open')).toBeDefined();
  });
});

describe('Tour.Target registration', () => {
  it('registers on mount, unregisters on unmount and notifies subscribers', () => {
    const listener = jest.fn();
    const unsubscribe = registry.subscribeTourTargets(listener);
    const view = render(<Tour.Target id="reg"><RNText>x</RNText></Tour.Target>);
    expect(registry.getTourTarget('reg')?.ref.current).toBeTruthy();
    expect(listener).toHaveBeenCalled();
    view.unmount();
    expect(registry.getTourTarget('reg')).toBeUndefined();
    unsubscribe();
  });

  it('does not register while disabled and keeps the latest of duplicates', () => {
    resetWarnOnce();
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const scrollRef = { current: null };
    const view = render(
      <>
        <Tour.Target id="dup" disabled><RNText>off</RNText></Tour.Target>
        <Tour.Target id="dup"><RNText>one</RNText></Tour.Target>
        <Tour.Target id="dup" scrollRef={scrollRef}><RNText>two</RNText></Tour.Target>
      </>
    );
    expect(registry.getTourTarget('dup')?.scrollRef).toBe(scrollRef);
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('share the id "dup"'));
    warn.mockRestore();
    view.unmount();
    expect(registry.getTourTarget('dup')).toBeUndefined();
  });
});
