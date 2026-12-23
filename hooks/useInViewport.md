# useInViewport

Know whether an element is inside the visible window, through an IntersectionObserver on the web and a `check()` you call on scroll on native.

## Metadata

- Import: `import { useInViewport } from '@plocks/ui';`
- Since: 0.5.0
- Tags: viewport, visibility, intersection, scroll
- Docs: https://plocks.dev/hooks/useInViewport
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/hooks/useInViewport/useInViewport.ts

## Definition

```ts
export interface UseInViewportReturn<T> {
  /** Attach to the element to watch (a `View`, or any component that forwards its ref to one). */
  ref: RefCallback<T>;
  /** `true` while any part of the element is inside the window. `false` until first measured. */
  inViewport: boolean;
  /**
   * Measures the element against the window now and updates `inViewport`.
   *
   * On the web you never need it: an `IntersectionObserver` reports changes.
   * React Native has no intersection observer, so on iOS and Android the
   * element is measured when the ref attaches and when the window resizes or
   * rotates, and **you call `check` whenever it may have moved**, typically
   * from the scrolling parent: `<ScrollView onScroll={check}
   * scrollEventThrottle={100}>` (the throttle sets how often it is measured).
   * It can also be passed as the element's `onLayout`. Stable identity; it
   * ignores its arguments.
   */
  check: () => void;
}

export function useInViewport<T = View>(): UseInViewportReturn<T>;
```

## Examples

### In viewport

Attach `ref` to the element. The web updates by itself; on iOS and Android pass `check` to the scroll container's `onScroll` (with `scrollEventThrottle`) so the element is re-measured while scrolling.

```tsx
import { ScrollView, View } from 'react-native';
import { Badge, Block, Text, useInViewport } from '@plocks/ui';

export function Demo() {
  const { ref, inViewport, check } = useInViewport();

  return (
    <Block>
      <Badge c={inViewport ? 'success' : 'gray'}>{inViewport ? 'In viewport' : 'Out of viewport'}</Badge>
      <ScrollView style={{ height: 160 }} onScroll={check} scrollEventThrottle={100}>
        <Block h={260} />
        <View ref={ref}>
          <Block bg="surface" p="lg" radius="md">
            <Text>Scroll me in and out of view</Text>
          </Block>
        </View>
        <Block h={260} />
      </ScrollView>
    </Block>
  );
}
```
