# usePrevious

Read the value a prop or state held before its latest change.

## Metadata

- Import: `import { usePrevious } from '@plocks/ui';`
- Since: 0.5.0
- Tags: previous, state, compare
- Docs: https://plocks.dev/hooks/usePrevious
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/hooks/usePrevious/usePrevious.ts

## Definition

```ts
export function usePrevious<T>(value: T): T | undefined;
```

## Examples

### Previous value

`usePrevious(value)` returns what `value` was before it last changed, and `undefined` until the first change.

```tsx
import { useState } from 'react';
import { Block, Button, DataList, usePrevious } from '@plocks/ui';

export function Demo() {
  const [count, setCount] = useState(0);
  const previous = usePrevious(count);

  return (
    <Block align="flex-start">
      <DataList
        labelWidth={100}
        data={[
          { label: 'Current', value: String(count) },
          { label: 'Previous', value: previous === undefined ? '—' : String(previous) },
        ]}
      />
      <Button onPress={() => setCount((value) => value + 1)}>Increment</Button>
    </Block>
  );
}
```
