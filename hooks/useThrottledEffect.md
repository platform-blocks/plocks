# useThrottledEffect

Run an effect at most once per interval while its dependencies keep changing.

## Metadata

- Import: `import { useThrottledEffect } from '@plocks/ui';`
- Since: 0.5.0
- Tags: throttle, effect, performance
- Docs: https://plocks.dev/hooks/useThrottledEffect
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/hooks/useThrottledEffect/useThrottledEffect.ts

## Definition

```ts
export function useThrottledEffect(effect: EffectCallback, deps: DependencyList, wait: number): void;
```

## Examples

### Throttled effect

The effect runs right away on the first change, then at most once per second while the value keeps changing, with one last run for the final value.

```tsx
import { useState } from 'react';
import { Block, Slider, Text, useThrottledEffect } from '@plocks/ui';

export function Demo() {
  const [value, setValue] = useState(20);
  const [runs, setRuns] = useState(0);

  useThrottledEffect(() => {
    setRuns((count) => count + 1);
  }, [value], 1000);

  return (
    <Block maw={320} fullWidth>
      <Slider value={value} onChange={setValue} />
      <Text size="sm" c="muted">Effect ran {runs} times</Text>
    </Block>
  );
}
```
