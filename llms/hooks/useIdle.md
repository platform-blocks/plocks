# useIdle

Detect when the user has been inactive for a set time, with a `reset` to report activity yourself.

## Metadata

- Import: `import { useIdle } from '@plocks/ui';`
- Since: 0.5.0
- Tags: idle, activity, inactivity, timeout
- Docs: https://plocks.dev/hooks/useIdle
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/hooks/useIdle/useIdle.ts

## Definition

```ts
export interface UseIdleOptions {
  /** The value before any activity has been seen. Pass `false` to start active and turn idle after the first `timeout`. @default true */
  initialState?: boolean;
}

export interface UseIdleReturn {
  /** Whether no activity has been seen for `timeout` ms. */
  idle: boolean;
  /** Report activity: clears `idle` and restarts the timeout. Identity is stable. */
  reset: () => void;
}

export function useIdle(timeout: number, options: UseIdleOptions = {}): UseIdleReturn;
```

## Examples

### Idle after 3 seconds

`useIdle(timeout)` returns `{ idle, reset }`. On the web any key, pointer, touch, scroll or wheel event on the document counts as activity. iOS and Android have no global input stream, so only returning to the foreground and keyboard changes are detected: call `reset()` from your own handlers, such as `onTouchStart` on a root view, as this demo does.

```tsx
import { Badge, Block, useIdle } from '@plocks/ui';

export function Demo() {
  const { idle, reset } = useIdle(3000, { initialState: false });

  return (
    <Block align="flex-start" p="lg" onTouchStart={reset}>
      <Badge variant="light" color={idle ? 'gray' : 'success'}>{idle ? 'Idle' : 'Active'}</Badge>
    </Block>
  );
}
```
