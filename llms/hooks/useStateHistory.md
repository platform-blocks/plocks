# useStateHistory

Keep every value a piece of state has held and step back and forward through them for undo and redo.

## Metadata

- Import: `import { useStateHistory } from '@plocks/ui';`
- Since: 0.5.0
- Tags: history, undo, redo, state
- Docs: https://plocks.dev/hooks/useStateHistory
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/hooks/useStateHistory/useStateHistory.ts

## Definition

```ts
export type UseStateHistoryReturn<T> = readonly [
  T,
  UseStateHistoryHandlers<T>,
  UseStateHistoryValue<T>,
];

export interface UseStateHistoryHandlers<T> {
  /** Sets a new value. Any values ahead of the current position are dropped. */
  set: (value: T) => void;
  /** Steps back in history, stopping at the first entry. @default steps = 1 */
  back: (steps?: number) => void;
  /** Steps forward in history, stopping at the latest entry. @default steps = 1 */
  forward: (steps?: number) => void;
  /** Clears the history back to the initial value. */
  reset: () => void;
}

export interface UseStateHistoryValue<T> {
  /** Every value set so far, oldest first. */
  history: T[];
  /** Index in `history` of the value currently returned. */
  current: number;
}

export function useStateHistory<T>(initialValue: T): UseStateHistoryReturn<T>;
```

## Examples

### Undo and redo

`set` records a value, `back` and `forward` move through the recorded ones, and the third tuple item exposes `history` and the `current` index.

```tsx
import { Block, Button, Row, Text, useStateHistory } from '@plocks/ui';

export function Demo() {
  const [value, { set, back, forward, reset }, { history, current }] = useStateHistory(1);

  return (
    <Block align="flex-start">
      <Text fw="600">{history.map((item, index) => (index === current ? `[${item}]` : item)).join('  ')}</Text>
      <Row gap="sm" wrap="wrap">
        <Button onPress={() => set(value * 2)}>Double</Button>
        <Button variant="outline" disabled={current === 0} onPress={() => back()}>Undo</Button>
        <Button variant="outline" disabled={current === history.length - 1} onPress={() => forward()}>
          Redo
        </Button>
        <Button variant="ghost" onPress={reset}>Reset</Button>
      </Row>
    </Block>
  );
}
```
