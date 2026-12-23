# useMap

Use a `Map` as component state: setting, deleting and clearing entries re-render the component.

## Metadata

- Import: `import { useMap } from '@plocks/ui';`
- Since: 0.5.0
- Tags: map, collection, state
- Docs: https://plocks.dev/hooks/useMap
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/hooks/useMap/useMap.ts

## Definition

```ts
export function useMap<K, V>(initialEntries?: Iterable<readonly [K, V]> | null): Map<K, V>;
```

## Examples

### Map of quantities

`useMap()` returns a real `Map` whose `set`, `delete` and `clear` trigger a render. The same object is returned every render, so depend on `map.size` or a derived value rather than the map itself.

```tsx
import { Block, Button, Row, Text, useMap } from '@plocks/ui';

export function Demo() {
  const cart = useMap<string, number>([['Apples', 2], ['Pears', 1]]);

  return (
    <Block gap="sm" align="flex-start">
      {[...cart].map(([name, quantity]) => (
        <Row key={name} gap="sm" align="center">
          <Text miw={80}>{name}</Text>
          <Button size="sm" variant="outline" onPress={() => cart.set(name, quantity + 1)}>
            {quantity}
          </Button>
          <Button size="sm" variant="ghost" onPress={() => cart.delete(name)}>Remove</Button>
        </Row>
      ))}
      <Button onPress={() => cart.set(`Item ${cart.size + 1}`, 1)}>Add item</Button>
    </Block>
  );
}
```
