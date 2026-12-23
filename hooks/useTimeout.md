# useTimeout

Schedule a function to run once after a delay, with `start` and `clear` controls that clean up on unmount.

## Metadata

- Import: `import { useTimeout } from '@plocks/ui';`
- Since: 0.5.0
- Tags: timeout, timer, delay
- Docs: https://plocks.dev/hooks/useTimeout
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/hooks/useTimeout/useTimeout.ts

## Definition

```ts
export interface UseTimeoutOptions {
  /** Start the timeout when the component mounts. Read on mount only. @default false */
  autoInvoke?: boolean;
}

export interface UseTimeoutReturn<Args extends unknown[] = []> {
  /** Schedule the call, replacing a pending one. Arguments are passed to the function. */
  start: (...args: Args) => void;
  /** Cancel the pending call, if any. */
  clear: () => void;
}

export function useTimeout<Args extends unknown[] = []>(fn: (...args: Args) => void, delay: number, options: UseTimeoutOptions = {}): UseTimeoutReturn<Args>;
```

## Examples

### Delayed call

`start()` schedules the function once after the delay, and calling it again restarts the wait. `clear()` cancels it; a pending call is also cancelled on unmount.

```tsx
import { useState } from 'react';
import { Badge, Button, Row, useTimeout } from '@plocks/ui';

export function Demo() {
  const [saved, setSaved] = useState(false);
  const { start, clear } = useTimeout(() => setSaved(false), 2000);

  return (
    <Row gap="md" align="center">
      <Button
        onPress={() => {
          setSaved(true);
          start();
        }}
      >
        Save
      </Button>
      <Button variant="ghost" onPress={clear}>Keep badge</Button>
      {saved ? <Badge variant="light">Saved</Badge> : null}
    </Row>
  );
}
```
