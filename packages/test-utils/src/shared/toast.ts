import { fakeTimersEnabled } from './timers';

/** Options of `waitForToastToHide`. */
export interface WaitForToastToHideOptions {
  /** Give up after this long (fake or real ms). Default 10000. */
  timeout?: number;
}

interface ToastWaitDeps<Match> {
  isOnScreen(name?: Match): boolean;
  advanceTimers(ms: number): Promise<void>;
  waitFor(assertion: () => void, options: { timeout: number }): Promise<unknown>;
}

export function createWaitForToastToHide<Match>({ isOnScreen, advanceTimers, waitFor }: ToastWaitDeps<Match>) {
  return async function waitForToastToHide(
    name?: Match,
    { timeout = 10_000 }: WaitForToastToHideOptions = {}
  ): Promise<number> {
    const stillThere = () =>
      new Error(`The toast${name === undefined ? '' : ` ${String(name)}`} is still on screen after ${timeout}ms.`);
    if (!fakeTimersEnabled()) {
      await waitFor(
        () => {
          if (isOnScreen(name)) throw stillThere();
        },
        { timeout }
      );
      return 0;
    }
    let elapsed = 0;
    while (isOnScreen(name)) {
      if (elapsed >= timeout) throw stillThere();
      await advanceTimers(100);
      elapsed += 100;
    }
    return elapsed;
  };
}
