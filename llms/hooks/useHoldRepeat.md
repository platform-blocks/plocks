# useHoldRepeat

Fire a callback once on press and then repeatedly while the press is held, for steppers and other auto-repeat buttons.

## Metadata

- Import: `import { useHoldRepeat } from '@plocks/ui';`
- Since: 0.5.0
- Tags: press, hold, repeat, stepper, pressable
- Docs: https://plocks.dev/hooks/useHoldRepeat
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/hooks/useHoldRepeat/useHoldRepeat.ts

## Definition

```ts
export interface UseHoldRepeatOptions {
  /** Time (ms) the press must be held before repeating starts. @default 400 */
  delay?: number;
  /** Time (ms) between repeats. @default 80 */
  interval?: number;
  /** Shorten the time between repeats the longer the press is held. @default false */
  accelerate?: boolean;
  /** Ignore presses, and stop a hold in progress. @default false */
  disabled?: boolean;
}

export interface UseHoldRepeatReturn {
  /** Press started: fires the callback and begins the hold. RN `Pressable`. */
  onPressIn: (event?: GestureResponderEvent) => void;
  /** Press released (or the responder was taken away): ends the hold. RN `Pressable`. */
  onPressOut: (event?: GestureResponderEvent) => void;
  /** Whether a press is currently held. */
  isHolding: boolean;
}

export function useHoldRepeat(callback: () => void, options: UseHoldRepeatOptions = {}): UseHoldRepeatReturn;
```

## Examples

### Hold to repeat

Spread `onPressIn` and `onPressOut` onto a `Button` or `Pressable`. A tap fires once; holding repeats after `delay` every `interval` ms, and `accelerate` speeds the repeats up the longer the press lasts. `disabled` stops a hold in progress, here at the limits.

```tsx
import { useState } from 'react';
import { Button, Row, Text, useHoldRepeat } from '@plocks/ui';

const MIN = 0;
const MAX = 100;

export function Demo() {
  const [value, setValue] = useState(50);
  const decrement = useHoldRepeat(() => setValue((v) => Math.max(MIN, v - 1)), {
    accelerate: true,
    disabled: value <= MIN,
  });
  const increment = useHoldRepeat(() => setValue((v) => Math.min(MAX, v + 1)), {
    accelerate: true,
    disabled: value >= MAX,
  });

  return (
    <Row gap="md" align="center">
      <Button variant="outline" disabled={value <= MIN} onPressIn={decrement.onPressIn} onPressOut={decrement.onPressOut}>
        −
      </Button>
      <Text ff="monospace" fw="700" ta="center" miw={40}>{value}</Text>
      <Button variant="outline" disabled={value >= MAX} onPressIn={increment.onPressIn} onPressOut={increment.onPressOut}>
        +
      </Button>
    </Row>
  );
}
```
