# useDebouncedState

Hold state whose setter applies the new value only after calls stop for a set time.

## Metadata

- Import: `import { useDebouncedState } from '@plocks/ui';`
- Since: 0.5.0
- Tags: debounce, state, performance
- Docs: https://plocks.dev/hooks/useDebouncedState
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/hooks/useDebouncedState/useDebouncedState.ts

## Definition

```ts
export interface UseDebouncedStateOptions {
  /** Apply the first call after a quiet period immediately, and debounce the calls that follow it. @default false */
  leading?: boolean;
}

export type UseDebouncedStateReturn<T> = [value: T, setValue: (next: SetStateAction<T>) => void];

export function useDebouncedState<T>(initialValue: T | (() => T), wait: number, options: UseDebouncedStateOptions = {}): UseDebouncedStateReturn<T>;
```

## Examples

### Debounced state

The setter applies the last value 300 ms after calls stop, so the component re-renders once per pause instead of once per keystroke. Pass `{ leading: true }` to apply the first call immediately.

```tsx
import { Block, Input, Text, useDebouncedState } from '@plocks/ui';

export function Demo() {
  const [query, setQuery] = useDebouncedState('', 300);

  return (
    <Block>
      <Input label="Search" placeholder="Type to search…" onChangeText={setQuery} />
      <Text size="sm" c="muted">Debounced: {query || '—'}</Text>
    </Block>
  );
}
```
