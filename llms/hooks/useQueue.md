# useQueue

Split a list into a limited number of active items and a waiting queue that fills freed slots.

## Metadata

- Import: `import { useQueue } from '@plocks/ui';`
- Since: 0.5.0
- Tags: queue, limit, notifications, state
- Docs: https://plocks.dev/hooks/useQueue
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/hooks/useQueue/useQueue.ts

## Definition

```ts
export interface UseQueueOptions<T> {
  /** Items the queue starts with; the first `limit` are active. @default [] */
  initialValues?: T[];
  /** How many items are active (in `state`) at once; the rest wait in `queue`. */
  limit: number;
}

export interface UseQueueReturn<T> {
  /** The active items: the first `limit` of everything added. */
  state: T[];
  /** The items waiting for a slot, in the order they were added. */
  queue: T[];
  /** Adds items; they become active when there is room, otherwise they wait. */
  add: (...items: T[]) => void;
  /**
   * Rewrites all items (active then waiting) and re-splits the result at
   * `limit`. Return a filtered list to remove items; waiting ones move up.
   */
  update: (fn: (items: T[]) => T[]) => void;
  /** Drops every waiting item, keeping the active ones. */
  cleanQueue: () => void;
}

export function useQueue<T>({ initialValues = [], limit }: UseQueueOptions<T>): UseQueueReturn<T>;
```

## Examples

### Limited queue

With `limit: 2` the first two items are in `state` and the rest wait in `queue`. Removing an active item through `update` moves the next waiting one up.

```tsx
import { Badge, Block, Button, Row, useQueue } from '@plocks/ui';

export function Demo() {
  const { state, queue, add, update, cleanQueue } = useQueue<number>({ initialValues: [1], limit: 2 });
  const next = Math.max(0, ...state, ...queue) + 1;

  return (
    <Block align="flex-start">
      <Row gap="xs" wrap="wrap">
        {state.map((item) => <Badge key={item}>Active {item}</Badge>)}
        {queue.map((item) => <Badge key={item} variant="outline">Waiting {item}</Badge>)}
      </Row>
      <Row gap="sm" wrap="wrap">
        <Button onPress={() => add(next)}>Add</Button>
        <Button variant="outline" onPress={() => update((items) => items.slice(1))}>Finish first</Button>
        <Button variant="ghost" onPress={cleanQueue}>Clean queue</Button>
      </Row>
    </Block>
  );
}
```
