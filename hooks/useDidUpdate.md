# useDidUpdate

Run an effect when its dependencies change but not on the first render.

## Metadata

- Import: `import { useDidUpdate } from '@plocks/ui';`
- Since: 0.5.0
- Tags: effect, lifecycle, update
- Docs: https://plocks.dev/hooks/useDidUpdate
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/hooks/useDidUpdate/useDidUpdate.ts

## Definition

```ts
export function useDidUpdate(effect: EffectCallback, deps?: DependencyList): void;
```

## Examples

### Skip the first render

The effect does not run on mount, so the counter stays at 0 until the selection changes.

```tsx
import { useState } from 'react';
import { Block, SegmentedControl, Text, useDidUpdate } from '@plocks/ui';

const SORTS = [
  { label: 'Newest', value: 'newest' },
  { label: 'Oldest', value: 'oldest' },
  { label: 'Popular', value: 'popular' },
];

export function Demo() {
  const [sort, setSort] = useState('newest');
  const [changes, setChanges] = useState(0);

  useDidUpdate(() => {
    setChanges((count) => count + 1);
  }, [sort]);

  return (
    <Block align="flex-start">
      <SegmentedControl data={SORTS} value={sort} onChange={setSort} />
      <Text size="sm" c="muted">Sort changed {changes} times</Text>
    </Block>
  );
}
```
