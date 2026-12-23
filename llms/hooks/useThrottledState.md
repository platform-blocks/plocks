# useThrottledState

Hold state whose setter applies updates at most once per interval.

## Metadata

- Import: `import { useThrottledState } from '@plocks/ui';`
- Since: 0.5.0
- Tags: throttle, state, performance
- Docs: https://plocks.dev/hooks/useThrottledState
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/hooks/useThrottledState/useThrottledState.ts

## Definition

```ts
export type UseThrottledStateReturn<T> = [
  value: T,
  setValue: UseThrottledCallbackReturn<(next: SetStateAction<T>) => void>,
];

export function useThrottledState<T>(initialValue: T | (() => T), wait: number): UseThrottledStateReturn<T>;
```

## Examples

### Throttled state

The setter applies the first update immediately and then at most one per 500 ms, ending on the last value passed. The slider is uncontrolled, so only the throttled value re-renders the demo.

```tsx
import { Block, Slider, Text, useThrottledState } from '@plocks/ui';

export function Demo() {
  const [value, setValue] = useThrottledState(20, 500);

  return (
    <Block maw={320} fullWidth>
      <Slider defaultValue={20} onChange={setValue} />
      <Text size="sm" ff="monospace">Throttled: {value}</Text>
    </Block>
  );
}
```
