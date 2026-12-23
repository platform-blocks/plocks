# useOrientation

Read whether the window is in portrait or landscape, along with its width and height, updating on rotation and resize.

## Metadata

- Import: `import { useOrientation } from '@plocks/ui';`
- Since: 0.5.0
- Tags: orientation, portrait, landscape, dimensions
- Docs: https://plocks.dev/hooks/useOrientation
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/hooks/useOrientation/useOrientation.ts

## Definition

```ts
export interface UseOrientationReturn {
  /** `'landscape'` when the window is at least as wide as it is tall, otherwise `'portrait'`. */
  orientation: Orientation;
  /** Window width in layout points (CSS pixels on the web). */
  width: number;
  /** Window height in layout points (CSS pixels on the web). */
  height: number;
}

export type Orientation = 'portrait' | 'landscape';

export function useOrientation(): UseOrientationReturn;
```

## Examples

### Orientation

Rotate the device or resize the window: `orientation` is `landscape` when the window is at least as wide as it is tall.

```tsx
import { DataList, useOrientation } from '@plocks/ui';

export function Demo() {
  const { orientation, width, height } = useOrientation();

  return (
    <DataList
      labelWidth={110}
      data={[
        { label: 'Orientation', value: orientation },
        { label: 'Width', value: String(Math.round(width)) },
        { label: 'Height', value: String(Math.round(height)) },
      ]}
    />
  );
}
```
