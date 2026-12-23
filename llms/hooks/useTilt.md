# useTilt

Track the pointer position over an element, and optionally the device orientation, as normalized roll and tilt shared values.

## Metadata

- Import: `import { useTilt } from '@plocks/ui';`
- Since: 0.5.0
- Tags: tilt, pointer, parallax, gyroscope, reanimated
- Docs: https://plocks.dev/hooks/useTilt
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/hooks/useTilt/useTilt.ts

## Definition

```ts
export interface UseTiltOptions {
  /** The value reported at the element's edges; `roll` and `tilt` stay within `-max…max`. @default 1 */
  max?: number;
  /**
   * Track the pointer across the whole window instead of over the element
   * (web). On iOS and Android touches only reach the element itself, so there
   * the touch position is measured against the window instead of the element.
   * @default false
   */
  trackWindow?: boolean;
  /**
   * Also follow the device's orientation while no pointer is over the element:
   * the web `deviceorientation` event, or the optional `expo-sensors` package
   * on iOS and Android (pointer-only when it is not installed). The pose the
   * device is in at the first reading is neutral, and ±30° from it reaches the
   * edges. iOS Safari asks for motion access on the first press.
   * @default false
   */
  gyroscope?: boolean;
  /** Return to the centre when the pointer leaves or the touch ends. @default true */
  reset?: boolean;
  /** Stop tracking and return to the centre. @default false */
  disabled?: boolean;
  /** Called with plain numbers on every change, for consumers that do not use the shared values. */
  onChange?: (values: UseTiltValues) => void;
}

export interface UseTiltReturn {
  /** Attach to the element the pointer is tracked over. */
  ref: (node: View | null) => void;
  /** Spread onto the same element. Touch handlers on iOS / Android; empty on web, where DOM pointer events are used. */
  handlers: UseTiltHandlers;
  /** Horizontal position as a reanimated shared value, `-max…max`. */
  roll: SharedValue<number>;
  /** Vertical position as a reanimated shared value, `-max…max`. */
  tilt: SharedValue<number>;
  /** Whether a pointer is over the element (or a touch is down on it). */
  active: boolean;
}

export interface UseTiltValues {
  /** Horizontal position, `-max` (left edge) to `max` (right edge). */
  roll: number;
  /** Vertical position, `-max` (top edge) to `max` (bottom edge). */
  tilt: number;
}

export interface UseTiltHandlers {
  /** Native: a touch began on the element. */
  onTouchStart?: (event: GestureResponderEvent) => void;
  /** Native: the touch moved. */
  onTouchMove?: (event: GestureResponderEvent) => void;
  /** Native: the touch lifted. */
  onTouchEnd?: (event: GestureResponderEvent) => void;
  /** Native: the system took the touch away. */
  onTouchCancel?: (event: GestureResponderEvent) => void;
}

export function useTilt(options: UseTiltOptions = {}): UseTiltReturn;
```

## Examples

### Pointer tilt

`useTilt()` returns a `ref`, `handlers` and the `roll` / `tilt` shared values (−1…1 across the element). Drive an animated style from them; nothing re-renders while the pointer moves.

```tsx
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { Text, useTheme, useTilt } from '@plocks/ui';

export function Demo() {
  const theme = useTheme();
  const { ref, handlers, roll, tilt } = useTilt();
  const style = useAnimatedStyle(() => ({
    transform: [
      { perspective: 600 },
      { rotateY: `${roll.value * 20}deg` },
      { rotateX: `${-tilt.value * 20}deg` },
    ],
  }));

  return (
    <Animated.View
      ref={ref}
      {...handlers}
      style={[{ width: 200, height: 120, borderRadius: 12, borderWidth: 1, borderColor: theme.backgrounds.border, alignItems: 'center', justifyContent: 'center' }, style]}
    >
      <Text fw="semibold">Move over me</Text>
    </Animated.View>
  );
}
```

### Gyroscope and onChange

With `gyroscope` the values also follow the device's orientation while no pointer is over the element (native needs the optional `expo-sensors` package). `onChange` reports the plain numbers.

```tsx
import { useState } from 'react';
import { View } from 'react-native';
import { Text, useTheme, useTilt } from '@plocks/ui';

export function Demo() {
  const theme = useTheme();
  const [values, setValues] = useState({ roll: 0, tilt: 0 });
  const { ref, handlers } = useTilt({ gyroscope: true, onChange: setValues });

  return (
    <View ref={ref} {...handlers} style={{ width: 200, height: 120, borderRadius: 12, borderWidth: 1, borderColor: theme.backgrounds.border, alignItems: 'center', justifyContent: 'center' }}>
      <Text ff="monospace">roll {values.roll.toFixed(2)}</Text>
      <Text ff="monospace">tilt {values.tilt.toFixed(2)}</Text>
    </View>
  );
}
```
