# useTimer

Drive a drift-free stopwatch or countdown with start, pause, resume, restart and reset controls.

## Metadata

- Import: `import { useTimer } from '@plocks/ui';`
- Since: 0.5.0
- Tags: timer, stopwatch, countdown, time
- Docs: https://plocks.dev/hooks/useTimer
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/hooks/useTimer/useTimer.ts

## Definition

```ts
export interface UseTimerOptions {
  /** Count down from `startMs` to zero instead of counting up. @default false */
  countdown?: boolean;
  /** The countdown's duration, or the value a stopwatch starts from, in ms. Applied on mount, `reset()` and `restart()`. @default 0 */
  startMs?: number;
  /** Start on mount. @default false */
  autoStart?: boolean;
  /** How often the values update, in ms. Use 10 to show centiseconds. @default 1000 */
  interval?: number;
  /** Called once each time a countdown reaches zero. A stopwatch never completes. */
  onComplete?: () => void;
}

export interface UseTimerReturn {
  /** Milliseconds run so far, rounded down to a multiple of `interval`. A stopwatch counts from `startMs`. */
  elapsed: number;
  /** Milliseconds left in a countdown; always 0 for a stopwatch. */
  remaining: number;
  /** The milliseconds to display: `remaining` for a countdown, `elapsed` for a stopwatch. */
  value: number;
  /** Whole hours of `value` (not wrapped at 24). */
  hours: number;
  /** Minutes of `value`, 0 to 59. */
  minutes: number;
  /** Seconds of `value`, 0 to 59. */
  seconds: number;
  /** Milliseconds of `value`, 0 to 999. */
  milliseconds: number;
  /** `idle` before the first start and after `reset()`, then `running`, `paused` or `completed`. */
  status: UseTimerStatus;
  /** Start from idle, resume from paused, or run again after completion. No-op while running. */
  start: () => void;
  /** Pause a running timer, keeping its progress. */
  pause: () => void;
  /** Resume a paused timer from where it stopped. */
  resume: () => void;
  /** Go back to the initial value and start running. */
  restart: () => void;
  /** Go back to the initial value and stop (`idle`). */
  reset: () => void;
}

export type UseTimerStatus = 'idle' | 'running' | 'paused' | 'completed';

export function useTimer(options: UseTimerOptions = {}): UseTimerReturn;
```

## Examples

### Stopwatch

With no options `useTimer` counts up. `interval: 10` updates every centisecond; `pause` and `resume` keep the exact progress, and `reset` returns to idle.

```tsx
import { Block, Button, Row, Text, useTimer } from '@plocks/ui';

const pad = (value: number) => String(value).padStart(2, '0');

export function Demo() {
  const timer = useTimer({ interval: 10 });
  const running = timer.status === 'running';

  return (
    <Block gap="md" align="flex-start">
      <Text size="xl" fw="700" ff="monospace">
        {pad(timer.minutes)}:{pad(timer.seconds)}.{pad(Math.floor(timer.milliseconds / 10))}
      </Text>
      <Row gap="sm">
        <Button onPress={running ? timer.pause : timer.start}>{running ? 'Pause' : 'Start'}</Button>
        <Button variant="ghost" onPress={timer.reset}>Reset</Button>
      </Row>
    </Block>
  );
}
```

### Countdown

`countdown: true` counts down from `startMs` and ends with status `completed`, calling `onComplete` once. `value` is the time to display in either mode; `restart` runs it again from the top.

```tsx
import { Block, Button, Row, Text, useTimer } from '@plocks/ui';

const pad = (value: number) => String(value).padStart(2, '0');

export function Demo() {
  const timer = useTimer({ countdown: true, startMs: 90_000 });
  const running = timer.status === 'running';

  return (
    <Block gap="md" align="flex-start">
      <Text size="xl" fw="700" ff="monospace" c={timer.status === 'completed' ? 'success' : undefined}>
        {pad(timer.minutes)}:{pad(timer.seconds)}
      </Text>
      <Row gap="sm">
        <Button onPress={running ? timer.pause : timer.start}>{running ? 'Pause' : 'Start'}</Button>
        <Button variant="ghost" onPress={timer.restart}>Restart</Button>
      </Row>
    </Block>
  );
}
```
