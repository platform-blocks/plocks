# useMounted

Know whether the component has mounted, to defer client-only rendering until after the first commit.

## Metadata

- Import: `import { useMounted } from '@plocks/ui';`
- Since: 0.5.0
- Tags: lifecycle, mount, ssr
- Docs: https://plocks.dev/hooks/useMounted
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/hooks/useMounted/useMounted.ts

## Definition

```ts
export function useMounted(): boolean;
```

## Examples

### Client-only content

`useMounted()` is `false` for the first render, on the server and the client alike, and `true` after mount, so content that depends on the clock or the device can wait without a hydration mismatch.

```tsx
import { Skeleton, Text, useMounted } from '@plocks/ui';

export function Demo() {
  const mounted = useMounted();

  return mounted ? (
    <Text ff="monospace">{new Date().toLocaleTimeString()}</Text>
  ) : (
    <Skeleton w={96} h={20} />
  );
}
```
