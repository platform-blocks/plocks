# useCounter

Keep a number with increment, decrement, set and reset handlers, clamped between a minimum and a maximum.

## Metadata

- Import: `import { useCounter } from '@plocks/ui';`
- Since: 0.5.0
- Tags: counter, number, increment, clamp
- Docs: https://plocks.dev/hooks/useCounter
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/hooks/useCounter/useCounter.ts

## Definition

```ts
export interface UseCounterOptions {
  /** Lowest value the counter can reach. @default -Infinity */
  min?: number;
  /** Highest value the counter can reach. @default Infinity */
  max?: number;
  /** Amount `increment` and `decrement` move by. @default 1 */
  step?: number;
}

export type UseCounterReturn = readonly [number, UseCounterHandlers];

export interface UseCounterHandlers {
  /** Adds `step`, stopping at `max`. */
  increment: () => void;
  /** Subtracts `step`, stopping at `min`. */
  decrement: () => void;
  /** Sets the count, clamped to `min`/`max`. */
  set: (value: number) => void;
  /** Returns to the initial value (clamped). */
  reset: () => void;
}

export function useCounter(initialValue = 0, options: UseCounterOptions = {}): UseCounterReturn;
```

## Examples

### Clamped counter

`useCounter(initial, { min, max, step })` returns the count and its handlers. The count stops at `min` and `max`.

```tsx
import { Button, Row, Text, useCounter } from '@plocks/ui';

export function Demo() {
  const [count, { increment, decrement, reset }] = useCounter(4, { min: 0, max: 10, step: 2 });

  return (
    <Row gap="sm" align="center">
      <Button variant="outline" onPress={decrement}>−2</Button>
      <Text fw="600" miw={32} ta="center">{count}</Text>
      <Button variant="outline" onPress={increment}>+2</Button>
      <Button variant="ghost" onPress={reset}>Reset</Button>
    </Row>
  );
}
```
