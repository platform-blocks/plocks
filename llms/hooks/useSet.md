# useSet

Use a `Set` as component state: adding, deleting and clearing re-render the component.

## Metadata

- Import: `import { useSet } from '@plocks/ui';`
- Since: 0.5.0
- Tags: set, collection, state
- Docs: https://plocks.dev/hooks/useSet
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/hooks/useSet/useSet.ts

## Definition

```ts
export function useSet<T>(initialValues?: Iterable<T> | null): Set<T>;
```

## Examples

### Set of tags

`useSet()` returns a real `Set` whose `add`, `delete` and `clear` trigger a render. The same object is returned every render, so depend on `set.size` rather than the set itself.

```tsx
import { Block, Button, Chip, Row, useSet } from '@plocks/ui';

const TAGS = ['react', 'native', 'web', 'expo'];

export function Demo() {
  const selected = useSet<string>(['react']);

  return (
    <Block align="flex-start">
      <Row gap="xs" wrap="wrap">
        {TAGS.map((tag) => (
          <Chip
            key={tag}
            checked={selected.has(tag)}
            onChange={(checked) => (checked ? selected.add(tag) : selected.delete(tag))}
          >
            {tag}
          </Chip>
        ))}
      </Row>
      <Button variant="ghost" onPress={() => selected.clear()}>Clear ({selected.size})</Button>
    </Block>
  );
}
```
