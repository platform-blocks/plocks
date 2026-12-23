# useInterval

Run a function on a fixed interval with `start`, `stop` and `toggle` controls, always calling the latest function without restarting the timer.

## Metadata

- Import: `import { useInterval } from '@plocks/ui';`
- Since: 0.5.0
- Tags: interval, timer, polling
- Docs: https://plocks.dev/hooks/useInterval
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/hooks/useInterval/useInterval.ts

## Definition

```ts
export interface UseIntervalOptions {
  /** Start the interval when the component mounts. Read on mount only. @default false */
  autoInvoke?: boolean;
}

export interface UseIntervalReturn {
  /** Start the interval. No-op while it is already running. */
  start: () => void;
  /** Stop the interval. */
  stop: () => void;
  /** Start the interval when stopped, stop it when running. */
  toggle: () => void;
  /** Whether the interval is currently running. */
  active: boolean;
}

export function useInterval(fn: () => void, interval: number, options: UseIntervalOptions = {}): UseIntervalReturn;
```

## Examples

### Start and stop

`useInterval(fn, ms)` returns `start`, `stop`, `toggle` and `active`. The interval is stopped until you start it (or pass `{ autoInvoke: true }`) and is cleared on unmount.

```tsx
import { useState } from 'react';
import { Button, Row, Text, useInterval } from '@plocks/ui';

export function Demo() {
  const [seconds, setSeconds] = useState(0);
  const interval = useInterval(() => setSeconds((s) => s + 1), 1000);

  return (
    <Row gap="md" align="center">
      <Button variant={interval.active ? 'filled' : 'outline'} onPress={interval.toggle}>
        {interval.active ? 'Stop' : 'Start'}
      </Button>
      <Text ff="monospace">{seconds}s</Text>
    </Row>
  );
}
```
