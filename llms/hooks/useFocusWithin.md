# useFocusWithin

Track whether focus is anywhere inside a container, on the web and on native.

## Metadata

- Import: `import { useFocusWithin } from '@plocks/ui';`
- Since: 0.5.0
- Tags: focus, focus-within, keyboard, forms
- Docs: https://plocks.dev/hooks/useFocusWithin
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/hooks/useFocusWithin/useFocusWithin.ts

## Definition

```ts
export interface UseFocusWithinOptions {
  /** Called when focus enters the container from outside it. */
  onFocus?: () => void;
  /** Called when focus leaves the container entirely. */
  onBlur?: () => void;
}

export interface UseFocusWithinReturn<T> {
  /** Attach to the container. On the web this is what listens (`focusin` / `focusout`). */
  ref: RefCallback<T>;
  /**
   * Spread on the same container. On iOS and Android these are the
   * `onFocus` / `onBlur` handlers that catch the events bubbling up from
   * children; on the web it is an empty object (the ref does the work).
   */
  handlers: UseFocusWithinHandlers;
  /** `true` while the container or anything inside it has focus. */
  focused: boolean;
}

export interface UseFocusWithinHandlers {
  /** Native only: receives the focus events that bubble up from focused children. */
  onFocus?: () => void;
  /** Native only: receives the blur events that bubble up from children. */
  onBlur?: () => void;
}

export function useFocusWithin<T = View>(options: UseFocusWithinOptions = {}): UseFocusWithinReturn<T>;
```

## Examples

### Focus within

Put both `ref` and `handlers` on the container. `focused` stays `true` while focus moves between the fields inside it.

```tsx
import { View } from 'react-native';
import { Badge, Block, Input, useFocusWithin } from '@plocks/ui';

export function Demo() {
  const { ref, handlers, focused } = useFocusWithin();

  return (
    <Block>
      <Badge c={focused ? 'primary' : 'gray'}>{focused ? 'Focus inside' : 'Focus outside'}</Badge>
      <View ref={ref} {...handlers}>
        <Block>
          <Input label="First name" />
          <Input label="Last name" />
        </Block>
      </View>
    </Block>
  );
}
```
