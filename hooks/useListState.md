# useListState

Manage an array in state with handlers for appending, inserting, removing, reordering and updating items.

## Metadata

- Import: `import { useListState } from '@plocks/ui';`
- Since: 0.5.0
- Tags: list, array, state, reorder
- Docs: https://plocks.dev/hooks/useListState
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/hooks/useListState/useListState.ts

## Definition

```ts
export type UseListStateReturn<T> = readonly [T[], UseListStateHandlers<T>];

export interface UseListStateHandlers<T> {
  /** Replaces the whole list (a value or an updater), like a `useState` setter. */
  setState: Dispatch<SetStateAction<T[]>>;
  /** Adds items to the end. */
  append: (...items: T[]) => void;
  /** Adds items to the start. */
  prepend: (...items: T[]) => void;
  /** Inserts items so the first one lands at `index`. */
  insert: (index: number, ...items: T[]) => void;
  /** Removes the last item. */
  pop: () => void;
  /** Removes the first item. */
  shift: () => void;
  /** Maps every item through `fn`. */
  apply: (fn: (item: T, index: number) => T) => void;
  /** Maps only the items `condition` accepts through `fn`. */
  applyWhere: (
    condition: (item: T, index: number) => boolean,
    fn: (item: T, index: number) => T,
  ) => void;
  /** Removes the items at the given indices. */
  remove: (...indices: number[]) => void;
  /** Moves the item at `from` to `to`, shifting the items in between. */
  reorder: (positions: { from: number; to: number }) => void;
  /** Exchanges the items at `from` and `to`. */
  swap: (positions: { from: number; to: number }) => void;
  /** Replaces the item at `index`. */
  setItem: (index: number, item: T) => void;
  /** Sets one property of the item at `index` (the item is copied, not mutated). */
  setItemProp: <K extends keyof T>(index: number, prop: K, value: T[K]) => void;
  /** Keeps only the items `fn` accepts. */
  filter: (fn: (item: T, index: number) => boolean) => void;
}

export function useListState<T>(initialValue: T[] | (() => T[]) = []): UseListStateReturn<T>;
```

## Examples

### List handlers

Each handler returns a new array: `append`, `prepend`, `insert`, `remove`, `pop`, `shift`, `reorder`, `swap`, `setItem`, `setItemProp`, `apply`, `applyWhere`, `filter` and `setState`.

```tsx
import { Badge, Block, Button, Row, useListState } from '@plocks/ui';

export function Demo() {
  const [items, handlers] = useListState(['Alpha', 'Beta', 'Gamma']);

  return (
    <Block align="flex-start">
      <Row gap="xs" wrap="wrap">
        {items.map((item, index) => (
          <Badge key={`${item}-${index}`} variant="light">{item}</Badge>
        ))}
      </Row>
      <Row gap="sm" wrap="wrap">
        <Button onPress={() => handlers.append(`Item ${items.length + 1}`)}>Append</Button>
        <Button variant="outline" onPress={() => handlers.reorder({ from: 0, to: items.length - 1 })}>
          First to last
        </Button>
        <Button variant="outline" onPress={() => handlers.apply((item) => item.toUpperCase())}>
          Uppercase
        </Button>
        <Button variant="ghost" onPress={handlers.pop}>Pop</Button>
      </Row>
    </Block>
  );
}
```

### Update item properties

`setItemProp(index, prop, value)` copies one item with a single property changed, which suits lists of form rows.

```tsx
import { Block, Checkbox, useListState } from '@plocks/ui';

export function Demo() {
  const [tasks, handlers] = useListState([
    { label: 'Design', done: true },
    { label: 'Build', done: false },
    { label: 'Ship', done: false },
  ]);

  return (
    <Block gap="sm">
      {tasks.map((task, index) => (
        <Checkbox
          key={task.label}
          label={task.label}
          checked={task.done}
          onChange={(done) => handlers.setItemProp(index, 'done', done)}
        />
      ))}
    </Block>
  );
}
```
