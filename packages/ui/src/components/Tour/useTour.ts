import { useCallback, useEffect, useId, useMemo, useRef } from 'react';
import { useLatestCallback } from '../../core/hooks/useLatestCallback';
import { useControllableState } from '../../hooks/useControllableState';
import { notifyTourTargets } from './registry';
import type { TourCloseReason, TourController, TourStep, UseTourOptions } from './types';

const clampIndex = (index: number, total: number) => Math.min(Math.max(0, Math.trunc(index) || 0), Math.max(0, total - 1));

/**
 * Headless state for a guided tour: which step is active and whether the tour
 * is showing. Pass the result to `<Tour controller={…} />`.
 *
 * @example
 * const tour = useTour({ steps });
 * <Button onPress={() => tour.start(0)}>Take the tour</Button>
 * <Tour controller={tour} />
 */
export function useTour(options: UseTourOptions): TourController {
  const { steps, onFinish, onSkip, onClose, onStepChange } = options;
  const generatedId = useId();
  const id = options.id ?? generatedId;
  const total = steps.length;
  const [opened, setOpened] = useControllableState<boolean>({
    value: options.opened,
    defaultValue: options.defaultOpened,
    finalValue: false,
    onChange: options.onOpenChange,
  });
  const [rawIndex, setIndex] = useControllableState<number>({
    value: options.step,
    defaultValue: options.defaultStep,
    finalValue: 0,
  });
  const index = clampIndex(rawIndex, total);
  const step: TourStep | undefined = steps[index];

  // Latest values for the stable callbacks below.
  const live = useRef({ steps, index, opened });
  live.current = { steps, index, opened };
  const notifyStep = useLatestCallback(onStepChange);
  const notifyFinish = useLatestCallback(onFinish);
  const notifySkip = useLatestCallback(onSkip);
  const notifyClose = useLatestCallback(onClose);

  const moveTo = useCallback((target: number) => {
    const { steps: list, index: current } = live.current;
    if (!Number.isFinite(target) || target < 0 || target >= list.length || target === current) return;
    setIndex(target);
    notifyStep(target, list[target]);
  }, [setIndex, notifyStep]);

  const start = useCallback((at?: number) => {
    if (at != null) moveTo(clampIndex(at, live.current.steps.length));
    if (!live.current.opened) setOpened(true);
  }, [moveTo, setOpened]);

  const close = useCallback((reason: TourCloseReason = 'programmatic') => {
    if (!live.current.opened) return;
    const { steps: list, index: current } = live.current;
    setOpened(false);
    notifyClose(reason, list[current], current);
    if (reason === 'finish') notifyFinish();
    else if (reason === 'skip') notifySkip(list[current], current);
  }, [setOpened, notifyClose, notifyFinish, notifySkip]);

  const finish = useCallback(() => close('finish'), [close]);
  const skip = useCallback(() => close('skip'), [close]);

  const next = useCallback(() => {
    const { steps: list, index: current } = live.current;
    if (current >= list.length - 1) finish();
    else moveTo(current + 1);
  }, [finish, moveTo]);

  const back = useCallback(() => moveTo(live.current.index - 1), [moveTo]);

  const goTo = useCallback((target: number | string) => {
    moveTo(typeof target === 'number' ? target : live.current.steps.findIndex((item) => item.id === target));
  }, [moveTo]);

  // onEnter / onLeave follow the resolved state, so they also fire when the
  // tour is driven through controlled `opened` / `step` props.
  const active = useRef<{ step: TourStep; index: number } | null>(null);
  const activeId = opened && step ? step.id : null;
  useEffect(() => {
    const previous = active.current;
    const current = live.current;
    const entering = activeId == null ? null : { step: current.steps[current.index], index: current.index };
    if (previous?.step.id === entering?.step.id) return;
    active.current = entering;
    previous?.step.onLeave?.(previous.step, previous.index);
    entering?.step.onEnter?.(entering.step, entering.index);
  }, [activeId]);

  return useMemo(() => ({
    id,
    opened,
    step,
    index,
    total,
    steps,
    start,
    next,
    back,
    goTo,
    finish,
    skip,
    close,
    remeasure: notifyTourTargets,
    isFirst: index === 0,
    isLast: index >= total - 1,
  }), [id, opened, step, index, total, steps, start, next, back, goTo, finish, skip, close]);
}
