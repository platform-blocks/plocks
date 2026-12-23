# useThrottledCallback

Wrap a function in a stable throttled callback that keeps the trailing call and exposes `cancel` and `flush`.

## Metadata

- Import: `import { useThrottledCallback } from '@plocks/ui';`
- Since: 0.5.0
- Tags: throttle, callback, performance
- Docs: https://plocks.dev/hooks/useThrottledCallback
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/hooks/useThrottledCallback/useThrottledCallback.ts

## Definition

```ts
export interface UseThrottledCallbackReturn<F extends AnyFunction> {
  /** Call the wrapped function, at most once per `wait` ms. Identity is stable across renders. */
  (...args: Parameters<F>): void;
  /** Drop the pending trailing call and let the next call run immediately. */
  cancel: () => void;
  /** Run the pending trailing call now, with the most recent args. */
  flush: () => void;
}

export function useThrottledCallback<F extends AnyFunction>(callback: F, wait: number): UseThrottledCallbackReturn<F>;
```

## Examples

### Throttled handler

The wrapped function runs on the first call, then at most once per second; calls in between collapse into one trailing call with the latest arguments. The wrapper keeps its identity and exposes `.cancel()` and `.flush()`.

```tsx
import { useState } from 'react';
import { Block, Slider, Text, useThrottledCallback } from '@plocks/ui';

export function Demo() {
  const [value, setValue] = useState(20);
  const [sent, setSent] = useState<number[]>([]);
  const send = useThrottledCallback((next: number) => setSent((prev) => [...prev, next].slice(-6)), 1000);

  return (
    <Block maw={320} fullWidth>
      <Slider
        value={value}
        onChange={(next) => {
          setValue(next);
          send(next);
        }}
      />
      <Text size="sm" ff="monospace">Sent: {sent.join(', ') || '—'}</Text>
    </Block>
  );
}
```
