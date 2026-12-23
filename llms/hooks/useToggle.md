# useToggle

Switch between two or more values in order, as a boolean toggle by default.

## Metadata

- Import: `import { useToggle } from '@plocks/ui';`
- Since: 0.5.0
- Tags: toggle, boolean, cycle, state
- Docs: https://plocks.dev/hooks/useToggle
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/hooks/useToggle/useToggle.ts

## Definition

```ts
export type UseToggleReturn<T> = readonly [T, UseToggleAction<T>];

export type UseToggleAction<T> = (next?: T | ((current: T) => T)) => void;

export function useToggle<T = boolean>(options: readonly T[] = BOOLEAN_OPTIONS as unknown as readonly T[]): UseToggleReturn<T>;
```

## Examples

### Boolean toggle

With no arguments `useToggle()` flips between `false` and `true`. Call `toggle()` to move to the next value.

```tsx
import { Button, useToggle } from '@plocks/ui';

export function Demo() {
  const [on, toggle] = useToggle();

  return (
    <Button variant={on ? 'filled' : 'outline'} onPress={() => toggle()}>
      {on ? 'On' : 'Off'}
    </Button>
  );
}
```

### Cycle through options

Pass a list to cycle through it in order; `toggle(value)` jumps straight to one of the options.

```tsx
import { Button, Row, useToggle } from '@plocks/ui';

export function Demo() {
  const [size, toggle] = useToggle(['sm', 'md', 'lg'] as const);

  return (
    <Row gap="sm" align="center">
      <Button size={size} onPress={() => toggle()}>Size: {size}</Button>
      <Button variant="ghost" onPress={() => toggle('sm')}>Back to sm</Button>
    </Row>
  );
}
```
