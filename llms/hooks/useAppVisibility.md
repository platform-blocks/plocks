# useAppVisibility

Know whether the app is visible or hidden, from the page visibility on the web and the app state on native.

## Metadata

- Import: `import { useAppVisibility } from '@plocks/ui';`
- Since: 0.5.0
- Tags: visibility, app-state, background, tab
- Docs: https://plocks.dev/hooks/useAppVisibility
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/hooks/useAppVisibility/useAppVisibility.ts

## Definition

```ts
export type AppVisibility = 'visible' | 'hidden';

export function useAppVisibility(): AppVisibility;
```

## Examples

### Pause while hidden

The counter only ticks while the app is visible. Switch tabs or send the app to the background and it stops.

```tsx
import { useEffect, useState } from 'react';
import { Badge, Row, Text, useAppVisibility } from '@plocks/ui';

export function Demo() {
  const visibility = useAppVisibility();
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    if (visibility === 'hidden') return;
    const id = setInterval(() => setSeconds((value) => value + 1), 1000);
    return () => clearInterval(id);
  }, [visibility]);

  return (
    <Row gap="sm" align="center">
      <Badge c={visibility === 'visible' ? 'success' : 'gray'}>{visibility}</Badge>
      <Text>{seconds}s visible</Text>
    </Row>
  );
}
```
