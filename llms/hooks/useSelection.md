# useSelection

Track which items of a list are selected, with select-all state for a header checkbox.

## Metadata

- Import: `import { useSelection } from '@plocks/ui';`
- Since: 0.5.0
- Tags: selection, select-all, list, table
- Docs: https://plocks.dev/hooks/useSelection
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/hooks/useSelection/useSelection.ts

## Definition

```ts
export interface UseSelectionOptions<T> {
  /** Every item that can be selected. `isAllSelected` / `isSomeSelected` are measured against it. */
  data: T[];
  /** Items selected on mount. @default [] */
  defaultSelection?: T[];
  /**
   * Clear the selection whenever `data` becomes a different array. Pass a
   * memoized `data` when this is on, or every render clears it.
   * @default false
   */
  resetSelectionOnDataChange?: boolean;
}

export type UseSelectionReturn<T> = readonly [T[], UseSelectionHandlers<T>];

export interface UseSelectionHandlers<T> {
  /** Adds an item to the selection (no-op when already selected). */
  select: (item: T) => void;
  /** Removes an item from the selection. */
  deselect: (item: T) => void;
  /** Selects the item when it is not selected, deselects it otherwise. */
  toggle: (item: T) => void;
  /** `true` when `data` is not empty and every item in it is selected. */
  isAllSelected: () => boolean;
  /** `true` when at least one item in `data` is selected. */
  isSomeSelected: () => boolean;
  /** Replaces the selection (a value or an updater). */
  setSelection: Dispatch<SetStateAction<T[]>>;
  /** Clears the selection. */
  resetSelection: () => void;
}

export function useSelection<T>({ data, defaultSelection = [], resetSelectionOnDataChange = false, }: UseSelectionOptions<T>): UseSelectionReturn<T>;
```

## Examples

### Select all

`isAllSelected()` and `isSomeSelected()` drive a header checkbox, while `toggle(item)` handles each row.

```tsx
import { Block, Checkbox, Divider, useSelection } from '@plocks/ui';

const FILES = ['report.pdf', 'photo.png', 'notes.txt'];

export function Demo() {
  const [selection, { toggle, isAllSelected, isSomeSelected, setSelection, resetSelection }] =
    useSelection({ data: FILES, defaultSelection: ['photo.png'] });
  const all = isAllSelected();

  return (
    <Block gap="sm">
      <Checkbox
        label={`${selection.length} selected`}
        checked={all}
        indeterminate={!all && isSomeSelected()}
        onChange={() => (all ? resetSelection() : setSelection(FILES))}
      />
      <Divider />
      {FILES.map((file) => (
        <Checkbox key={file} label={file} checked={selection.includes(file)} onChange={() => toggle(file)} />
      ))}
    </Block>
  );
}
```
