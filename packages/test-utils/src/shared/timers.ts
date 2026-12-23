import type { AdvanceTimersOptions } from './types';

/** The `act` of the Testing Library in use; both return something awaitable. */
export type ActLike = (callback: () => Promise<void>) => PromiseLike<unknown>;

type MaybeFakeTimer = typeof setTimeout & { _isMockFunction?: boolean; clock?: unknown };

/** True while Jest fake timers (modern or legacy) are installed. */
export function fakeTimersEnabled(): boolean {
  if (typeof jest === 'undefined') return false;
  const timer = setTimeout as MaybeFakeTimer;
  return timer._isMockFunction === true || Object.prototype.hasOwnProperty.call(timer, 'clock');
}

/** The timer helpers of an entry point, bound to that Testing Library's `act`. */
export interface TimerHelpers {
  advanceTimers(ms: number, options?: AdvanceTimersOptions): Promise<void>;
  settle(ms?: number): Promise<void>;
  enableFakeTimers(config?: Parameters<typeof jest.useFakeTimers>[0]): void;
  restoreRealTimers(): Promise<void>;
}

export function createTimerHelpers(act: ActLike): TimerHelpers {
  async function advanceTimers(ms: number, { step = 50 }: AdvanceTimersOptions = {}): Promise<void> {
    if (!fakeTimersEnabled()) {
      throw new Error(
        'advanceTimers() moves the Jest fake clock, and fake timers are not installed. ' +
          'Call enableFakeTimers() (or jest.useFakeTimers()) first, or use settle() to wait in real time.'
      );
    }
    const size = Math.max(1, step);
    let remaining = Math.max(0, ms);
    // At least one pass, so `advanceTimers(0)` still flushes effects and promises.
    do {
      const slice = Math.min(size, remaining);
      await act(async () => {
        jest.advanceTimersByTime(slice);
      });
      remaining -= slice;
    } while (remaining > 0);
  }

  async function settle(ms = 150): Promise<void> {
    if (fakeTimersEnabled()) {
      await advanceTimers(ms);
      return;
    }
    await act(async () => {
      await new Promise<void>((resolve) => setTimeout(resolve, ms));
    });
  }

  function enableFakeTimers(config?: Parameters<typeof jest.useFakeTimers>[0]): void {
    jest.useFakeTimers(config);
  }

  async function restoreRealTimers(): Promise<void> {
    if (!fakeTimersEnabled()) return;
    await act(async () => {
      jest.runOnlyPendingTimers();
    });
    jest.useRealTimers();
  }

  return { advanceTimers, settle, enableFakeTimers, restoreRealTimers };
}
