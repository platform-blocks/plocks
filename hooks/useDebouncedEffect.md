# useDebouncedEffect

Run an effect only after its dependencies have stopped changing for a set time.

## Metadata

- Import: `import { useDebouncedEffect } from '@plocks/ui';`
- Since: 0.5.0
- Tags: debounce, effect, performance
- Docs: https://plocks.dev/hooks/useDebouncedEffect
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/hooks/useDebouncedEffect/useDebouncedEffect.ts

## Definition

```ts
export function useDebouncedEffect(effect: EffectCallback, deps: DependencyList, wait: number): void;
```

## Examples

### Debounced autosave

The effect runs once the dependencies have been still for the wait, here 600 ms after the last keystroke. It may return a cleanup, which runs when the dependencies change again and on unmount.

```tsx
import { useState } from 'react';
import { Block, Input, Text, useDebouncedEffect } from '@plocks/ui';

export function Demo() {
  const [note, setNote] = useState('');
  const [saves, setSaves] = useState(0);

  useDebouncedEffect(() => {
    if (note) setSaves((count) => count + 1);
  }, [note], 600);

  return (
    <Block>
      <Input label="Note" placeholder="Type, then pause…" value={note} onChangeText={setNote} />
      <Text size="sm" c="muted">Saved {saves} times</Text>
    </Block>
  );
}
```
