# useThrottledValue

Derive a copy of a fast-changing value that updates at most once per interval.

## Metadata

- Import: `import { useThrottledValue } from '@plocks/ui';`
- Since: 0.5.0
- Tags: throttle, value, performance
- Docs: https://plocks.dev/hooks/useThrottledValue
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/hooks/useThrottledValue/useThrottledValue.ts

## Definition

```ts
export function useThrottledValue<T>(value: T, wait: number): T;
```

## Examples

### Throttled value

The throttled copy follows the live value at most once every 500 ms, and always ends on the latest value.

```tsx
import { useState } from 'react';
import { Block, DataList, Slider, useThrottledValue } from '@plocks/ui';

export function Demo() {
  const [value, setValue] = useState(20);
  const throttled = useThrottledValue(value, 500);

  return (
    <Block maw={320} fullWidth>
      <Slider value={value} onChange={setValue} />
      <DataList
        labelWidth={150}
        data={[
          { label: 'Live', value: String(value) },
          { label: 'Throttled (500ms)', value: String(throttled) },
        ]}
      />
    </Block>
  );
}
```
