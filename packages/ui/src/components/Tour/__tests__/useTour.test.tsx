import { act, renderHook } from '@testing-library/react-native';
import { useTour } from '../useTour';
import type { TourStep } from '../types';

const makeSteps = (): TourStep[] => [
  { id: 'a', content: 'A', onEnter: jest.fn(), onLeave: jest.fn() },
  { id: 'b', content: 'B', onEnter: jest.fn(), onLeave: jest.fn() },
  { id: 'c', content: 'C', onEnter: jest.fn(), onLeave: jest.fn() },
];

describe('useTour', () => {
  it('starts closed on the first step', () => {
    const { result } = renderHook(() => useTour({ steps: makeSteps() }));
    expect(result.current).toMatchObject({ opened: false, index: 0, total: 3, isFirst: true, isLast: false });
    expect(result.current.step?.id).toBe('a');
  });

  it('navigates with next, back and goTo', () => {
    const onStepChange = jest.fn();
    const steps = makeSteps();
    const { result } = renderHook(() => useTour({ steps, onStepChange }));
    act(() => result.current.start());
    expect(result.current.opened).toBe(true);
    act(() => result.current.next());
    expect(result.current.index).toBe(1);
    expect(onStepChange).toHaveBeenLastCalledWith(1, steps[1]);
    act(() => result.current.goTo('c'));
    expect(result.current).toMatchObject({ index: 2, isLast: true });
    act(() => result.current.back());
    expect(result.current.index).toBe(1);
    act(() => result.current.goTo(0));
    expect(result.current.isFirst).toBe(true);
  });

  it('ignores out-of-range and unknown destinations', () => {
    const onStepChange = jest.fn();
    const { result } = renderHook(() => useTour({ steps: makeSteps(), onStepChange }));
    act(() => result.current.back());
    act(() => result.current.goTo(7));
    act(() => result.current.goTo('nope'));
    expect(result.current.index).toBe(0);
    expect(onStepChange).not.toHaveBeenCalled();
  });

  it('finishes from the last step and reports it', () => {
    const onFinish = jest.fn();
    const onSkip = jest.fn();
    const onOpenChange = jest.fn();
    const { result } = renderHook(() => useTour({ steps: makeSteps(), defaultOpened: true, defaultStep: 2, onFinish, onSkip, onOpenChange }));
    act(() => result.current.next());
    expect(result.current.opened).toBe(false);
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onSkip).not.toHaveBeenCalled();
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
  });

  it('skips with the step it was closed on', () => {
    const onSkip = jest.fn();
    const steps = makeSteps();
    const { result } = renderHook(() => useTour({ steps, defaultOpened: true, defaultStep: 1, onSkip }));
    act(() => result.current.skip());
    expect(onSkip).toHaveBeenCalledWith(steps[1], 1);
    act(() => result.current.skip());
    expect(onSkip).toHaveBeenCalledTimes(1);
  });

  it('reports every close with its reason, and finish / skip only for their own', () => {
    const onClose = jest.fn();
    const onFinish = jest.fn();
    const onSkip = jest.fn();
    const steps = makeSteps();
    const { result } = renderHook(() => useTour({ steps, onClose, onFinish, onSkip }));
    act(() => result.current.close());
    expect(onClose).not.toHaveBeenCalled(); // already closed

    act(() => result.current.start(1));
    act(() => result.current.close());
    expect(result.current.opened).toBe(false);
    expect(onClose).toHaveBeenLastCalledWith('programmatic', steps[1], 1);

    act(() => result.current.start());
    act(() => result.current.close('escape-key'));
    expect(onClose).toHaveBeenLastCalledWith('escape-key', steps[1], 1);
    expect(onFinish).not.toHaveBeenCalled();
    expect(onSkip).not.toHaveBeenCalled();

    act(() => result.current.start());
    act(() => result.current.skip());
    expect(onClose).toHaveBeenLastCalledWith('skip', steps[1], 1);
    expect(onSkip).toHaveBeenCalledTimes(1);

    act(() => result.current.start(2));
    act(() => result.current.next());
    expect(onClose).toHaveBeenLastCalledWith('finish', steps[2], 2);
    expect(onFinish).toHaveBeenCalledTimes(1);
    expect(onSkip).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(4);
  });

  it('has a stable id, generated unless one is given', () => {
    const { result, rerender } = renderHook(({ id }: { id?: string }) => useTour({ steps: makeSteps(), id }), { initialProps: {} as { id?: string } });
    const generated = result.current.id;
    expect(generated).toBeTruthy();
    rerender({});
    expect(result.current.id).toBe(generated);
    rerender({ id: 'onboarding' });
    expect(result.current.id).toBe('onboarding');
  });

  it('start(index) opens at that step', () => {
    const { result } = renderHook(() => useTour({ steps: makeSteps() }));
    act(() => result.current.start(2));
    expect(result.current).toMatchObject({ opened: true, index: 2 });
  });

  it('calls onEnter and onLeave as the active step changes', () => {
    const steps = makeSteps();
    const { result } = renderHook(() => useTour({ steps }));
    expect(steps[0].onEnter).not.toHaveBeenCalled();
    act(() => result.current.start());
    expect(steps[0].onEnter).toHaveBeenCalledWith(steps[0], 0);
    act(() => result.current.next());
    expect(steps[0].onLeave).toHaveBeenCalledWith(steps[0], 0);
    expect(steps[1].onEnter).toHaveBeenCalledWith(steps[1], 1);
    act(() => result.current.finish());
    expect(steps[1].onLeave).toHaveBeenCalledTimes(1);
  });

  it('stays put when controlled until the props change', () => {
    const onStepChange = jest.fn();
    const onOpenChange = jest.fn();
    const steps = makeSteps();
    const { result, rerender } = renderHook(
      ({ step, opened }: { step: number; opened: boolean }) => useTour({ steps, step, opened, onStepChange, onOpenChange }),
      { initialProps: { step: 0, opened: true } }
    );
    act(() => result.current.next());
    expect(result.current.index).toBe(0);
    expect(onStepChange).toHaveBeenCalledWith(1, steps[1]);
    rerender({ step: 1, opened: true });
    expect(result.current.index).toBe(1);
    act(() => result.current.skip());
    expect(result.current.opened).toBe(true);
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it('keeps callback identities stable', () => {
    const steps = makeSteps();
    const { result, rerender } = renderHook(() => useTour({ steps }));
    const first = result.current;
    rerender({});
    expect(result.current).toBe(first);
    act(() => result.current.start());
    expect(result.current.next).toBe(first.next);
  });
});
