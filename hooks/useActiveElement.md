# useActiveElement

Track the focused DOM element. Native and server renders return null.

## Metadata

- Import: `import { useActiveElement } from '@plocks/ui';`
- Since: 0.4.0
- Docs: https://plocks.dev/hooks/useActiveElement
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/hooks/useActiveElement/index.ts

## Definition

```ts
export function useActiveElement(): Element | null;
```

## Examples

### Basics

Track the focused DOM element. Native and server renders return null.

```tsx
import { useActiveElement, Text, Input } from '@plocks/ui';

export function Demo() {
  return (
    <>
      <Input label="Focus this field" />
      <Text>{useActiveElement()?.tagName ?? 'No focused element'}</Text>
    </>
  );
}
```
