# useFocusReturn

Return keyboard focus to the element that had it once a custom surface closes (web only; a no-op on native).

## Metadata

- Import: `import { useFocusReturn } from '@plocks/ui';`
- Since: 0.5.0
- Tags: focus, restore, keyboard, overlay
- Docs: https://plocks.dev/hooks/useFocusReturn
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/hooks/useFocusReturn/useFocusReturn.ts

## Definition

```ts
export interface UseFocusReturnOptions {
  /** Whether the surface that takes focus (a panel, drawer, inline editor) is open. */
  opened: boolean;
  /**
   * Move focus back automatically when `opened` becomes `false` (or the
   * component unmounts while open). Turn off to call the returned function
   * yourself, for example after an exit animation.
   * @default true
   */
  shouldReturnFocus?: boolean;
}

export function useFocusReturn({ opened, shouldReturnFocus = true }: UseFocusReturnOptions): () => void;
```

## Examples

### Return focus

Open the panel with the keyboard, then close it: focus goes back to the button that opened it. Library overlays such as `Dialog` already do this themselves.

```tsx
import { Block, Button, Input, useDisclosure, useFocusReturn } from '@plocks/ui';

export function Demo() {
  const [opened, { open, close }] = useDisclosure(false);
  useFocusReturn({ opened });

  return (
    <Block align="flex-start">
      <Button onPress={open}>Edit name</Button>
      {opened ? (
        <Block>
          <Input label="Name" autoFocus />
          <Button variant="outline" onPress={close}>Done</Button>
        </Block>
      ) : null}
    </Block>
  );
}
```
