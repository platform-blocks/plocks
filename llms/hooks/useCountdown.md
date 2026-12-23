# useCountdown

Count down to a date or through a duration without drift, returning the time left split into days, hours, minutes and seconds.

## Metadata

- Import: `import { useCountdown } from '@plocks/ui';`
- Since: 0.5.0
- Tags: countdown, timer, date, time
- Docs: https://plocks.dev/hooks/useCountdown
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/hooks/useCountdown/useCountdown.ts

## Definition

```ts
export interface UseCountdownOptions {
  /** Count down to this moment (a `Date` or a timestamp in ms). Takes precedence over `countStart`. */
  targetDate?: Date | number;
  /** Count down through this many milliseconds, starting when `start()` is called. */
  countStart?: number;
  /** How often `count` updates, in ms. @default 1000 */
  interval?: number;
  /** Start on mount. @default true with `targetDate`, false with `countStart` */
  autoStart?: boolean;
  /** Called once each time the countdown reaches zero. */
  onComplete?: () => void;
}

export interface UseCountdownReturn extends DurationParts {
  /** Milliseconds remaining, rounded up to a multiple of `interval`; 0 once completed. */
  count: number;
  /** Whether the countdown is ticking. */
  running: boolean;
  /** Whether the countdown has reached zero. */
  completed: boolean;
  /** Start or resume. With `countStart`, starting after completion begins a new run. */
  start: () => void;
  /** Pause. With `countStart` the time left is kept; a `targetDate` keeps approaching. */
  stop: () => void;
  /** Stop and restore the initial count (the full duration, or the time left until `targetDate`). */
  reset: () => void;
}

export function useCountdown(options: UseCountdownOptions): UseCountdownReturn;
```

## Examples

### Count down to a date

Pass `targetDate` and the countdown starts on mount, returning the time left split into `days`, `hours`, `minutes` and `seconds`. The time left is recomputed from the clock on every tick, so it stays correct after the tab or app was in the background.

```tsx
import { useMemo } from 'react';
import { Block, Row, Text, useCountdown } from '@plocks/ui';

export function Demo() {
  const targetDate = useMemo(() => Date.now() + 3 * 86_400_000 + 4 * 3_600_000, []);
  const { days, hours, minutes, seconds } = useCountdown({ targetDate });
  const parts = [
    { label: 'days', value: days },
    { label: 'hours', value: hours },
    { label: 'min', value: minutes },
    { label: 'sec', value: seconds },
  ];

  return (
    <Row gap="lg">
      {parts.map((part) => (
        <Block key={part.label} align="center" gap={2}>
          <Text size="xl" fw="700" ff="monospace">{String(part.value).padStart(2, '0')}</Text>
          <Text size="xs" c="muted" tt="uppercase">{part.label}</Text>
        </Block>
      ))}
    </Row>
  );
}
```

### Count down a duration

Pass `countStart` (in ms) to count through a duration instead. It waits for `start()`, `stop()` pauses with the time left kept, and `onComplete` fires once at zero; starting again after that runs a new countdown.

```tsx
import { Button, useCountdown } from '@plocks/ui';

export function Demo() {
  const { seconds, running, start } = useCountdown({ countStart: 10_000 });

  return (
    <Button variant="outline" disabled={running} onPress={start}>
      {running ? `Resend code in ${seconds}s` : 'Resend code'}
    </Button>
  );
}
```
