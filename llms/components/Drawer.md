# Drawer

Drawer slides a panel in from an edge of the screen, as a modal overlay or a non-modal side panel.

## Metadata

- Import: `import { Drawer } from '@plocks/ui';`
- Since: 0.5.0
- Tags: drawer, panel, sidebar, sheet, overlay
- Docs: https://plocks.dev/components/Drawer
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/components/Drawer

## Props

- `opened`: boolean = false — Whether the drawer is shown. The exit transition runs when this turns false.
- `onClose`: () => void — Called when the user asks to close the drawer (close button, Escape, backdrop press, swipe, Android back) and the close guard allows it. Set `opened` to false in response.
- `position`: 'left' | 'right' | 'top' | 'bottom' | 'start' | 'end' = 'right' — Edge the drawer slides in from. @default 'right'
- `size`: DrawerSize = 'md' — Width (side drawers) or height (top / bottom) of the panel. @default 'md'
- `title`: string | null — Title shown in the header; also the drawer's accessible name.
- `accessibilityLabel`: string — Accessible name when there is no `title`.
- `titleProps`: Omit<TextProps, 'children'> — Override props applied to the title `<Text>`.
- `children`: ReactNode — Drawer body content. A direct child `<Drawer.Footer>` is pinned to the bottom like `footer`.
- `withCloseButton`: boolean = true — Show the close button in the header. @default true
- `closeButtonLabel`: string = 'Close drawer' — Accessible label of the close button. @default 'Close drawer'
- `withOverlay`: boolean = true — Dim and block the page behind the drawer. `false` makes it a non-modal panel: no scrim, no focus trap, and the page stays interactive. A non-modal drawer opened while a `Dialog` (or modal drawer) is open renders inside that dialog's window, above it; one that was already open stays under a dialog opened later.
- `closeOnBackdropPress`: boolean = true — Close when the scrim is pressed. @default true
- `closeOnEscape`: boolean = true — Close on Escape (web) and Android hardware back. @default true
- `trapFocus`: boolean = withOverlay — Keep Tab focus cycling inside the drawer (web). Setting it on a non-modal drawer (`withOverlay={false}`) also moves focus into the panel when it opens.
- `returnFocus`: boolean = true — Return focus to the element that had it when the drawer opened, if focus is inside the drawer when it closes (web). Applies to modal and non-modal drawers alike.
- `withSwipe`: boolean = true on iOS / Android, false on web — Swipe the panel toward its edge to dismiss it. @default true on iOS / Android, false on web
- `footer`: ReactNode — Content pinned to the bottom edge of the panel, usually its actions; the body above it scrolls.
- `radius`: number | 'xs' | 'sm' | 'md' | 'lg' | 'xl' = 0 — Corner radius of the panel's inner corners (px or a radius token). @default 0
- `keepMounted`: boolean = false — Keep the drawer's content mounted (hidden) while it is closed, so its state survives. A kept-mounted drawer renders in an overlay layer rather than in a native modal window, and stays in the one it was mounted in: rendered inside a `Dialog` it shows above that dialog, but rendered outside one it sits below any open `Dialog` on iOS / Android (a native modal window always draws over the app's root view).
- `fullScreenBelow`: BreakpointKey | number — Cover the whole viewport while it is narrower than this theme breakpoint (`'sm'`) or px width.
- `onBeforeClose`: DialogCloseGuard — Close guard: called before every user-initiated close with what asked. Return or resolve `false` to keep the drawer open; while a returned promise is pending, further close attempts are ignored (a swiped panel springs back). Descendants can add guards with `useDialogCloseGuard`.
- `transitionDuration`: number = 250 — Length of the slide transition in ms; `0` shows and hides instantly. Always 0 under reduced motion.
- `p`: SpacingValue — Body padding. Defaults to 20 (8 on top below the header); `p={0}` lets content run edge to edge, `px` / `py` / `pt` / … set single edges.
- `zIndex`: number = theme `modal` layer — Stacking order of a non-modal or kept-mounted drawer. @default theme `modal` layer
- `style`: StyleProp<ViewStyle> — Style overrides for the drawer body.
- `w`: DimensionProp — Width
- `h`: DimensionProp — Height
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`

Also accepts the shared props — base (`testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `pt` `pr` `pb` `pl` `px` `py`), visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`): https://plocks.dev/llms/guides/shared-props.md

## Sub-components

`Drawer.Footer` has no props interface of its own.

## Types

```ts
export type DrawerSize = number | 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'auto' | `${number}%`;
```

## Examples

### Basics

Control the drawer with `opened` and `onClose`; it slides in from the right edge, dims the page and traps focus until it is closed.

```tsx
import { useState } from 'react';

import { Button, Drawer, Text } from '@plocks/ui';

export function Demo() {
  const [opened, setOpened] = useState(false);

  return (
    <>
      <Button onPress={() => setOpened(true)}>Open drawer</Button>
      <Drawer opened={opened} title="Notifications" onClose={() => setOpened(false)}>
        <Text>You are all caught up.</Text>
      </Drawer>
    </>
  );
}
```

### Positions and sizes

`position` picks the edge: `left`, `right`, `top`, `bottom`, or the direction-aware `start` and `end`. `size` takes px, a percentage, a size token, or `'auto'` to fit the content.

```tsx
import { useState } from 'react';

import { Button, Drawer, Row, Text } from '@plocks/ui';
import type { DrawerPosition } from '@plocks/ui';

const POSITIONS: DrawerPosition[] = ['start', 'end', 'top', 'bottom'];

export function Demo() {
  const [position, setPosition] = useState<DrawerPosition | null>(null);

  return (
    <>
      <Row gap="sm" wrap="wrap">
        {POSITIONS.map((value) => (
          <Button key={value} variant="secondary" onPress={() => setPosition(value)}>{value}</Button>
        ))}
      </Row>
      <Drawer
        opened={position !== null}
        position={position ?? 'end'}
        size={position === 'top' || position === 'bottom' ? '40%' : 'sm'}
        title={`Position: ${position ?? ''}`}
        onClose={() => setPosition(null)}
      >
        <Text>Swipe toward the edge on a touch device, or press Escape.</Text>
      </Drawer>
    </>
  );
}
```

### Footer

A `Drawer.Footer` child (or the `footer` prop) pins actions to the bottom of the panel while the body scrolls above it.

```tsx
import { useState } from 'react';

import { Button, Checkbox, Drawer } from '@plocks/ui';

const FILTERS = ['In stock', 'On sale', 'Free shipping', 'New arrivals'];

export function Demo() {
  const [opened, setOpened] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const close = () => setOpened(false);

  const toggle = (filter: string) =>
    setSelected((current) => (current.includes(filter) ? current.filter((item) => item !== filter) : [...current, filter]));

  return (
    <>
      <Button onPress={() => setOpened(true)}>Filters</Button>
      <Drawer opened={opened} title="Filters" position="start" onClose={close}>
        {FILTERS.map((filter) => (
          <Checkbox key={filter} label={filter} checked={selected.includes(filter)} onChange={() => toggle(filter)} mb="sm" />
        ))}
        <Drawer.Footer>
          <Button variant="secondary" onPress={() => setSelected([])}>Reset</Button>
          <Button onPress={close}>Apply</Button>
        </Drawer.Footer>
      </Drawer>
    </>
  );
}
```

### Non-modal

`withOverlay={false}` drops the scrim and the focus trap, so the drawer works as a side panel next to a page that stays usable. Opened while a `Dialog` is open, it renders inside that dialog's window, above it.

```tsx
import { useState } from 'react';

import { Button, Drawer, Text } from '@plocks/ui';

export function Demo() {
  const [opened, setOpened] = useState(false);

  return (
    <>
      <Button onPress={() => setOpened((value) => !value)}>{opened ? 'Hide inspector' : 'Show inspector'}</Button>
      <Drawer opened={opened} title="Inspector" size="xs" withOverlay={false} onClose={() => setOpened(false)}>
        <Text>The page behind stays interactive.</Text>
      </Drawer>
    </>
  );
}
```

### Close guard

A drawer runs the same close guard as Dialog: `onBeforeClose` on the drawer, or `useDialogCloseGuard` from anything inside it, can refuse the close button, Escape, a backdrop press, a swipe or Android back.

```tsx
import { useState } from 'react';

import { Button, Drawer, Input, useDialogCloseGuard } from '@plocks/ui';

function ProfileForm() {
  const [name, setName] = useState('');
  const [confirming, setConfirming] = useState(false);

  // The first attempt to leave with edits is refused; the second goes through.
  useDialogCloseGuard(() => {
    if (!name || confirming) return true;
    setConfirming(true);
    return false;
  });

  return (
    <Input
      label="Display name"
      value={name}
      onChangeText={setName}
      description={confirming ? 'Unsaved changes. Close again to discard them.' : undefined}
    />
  );
}

export function Demo() {
  const [opened, setOpened] = useState(false);

  return (
    <>
      <Button onPress={() => setOpened(true)}>Edit profile</Button>
      <Drawer opened={opened} title="Edit profile" onClose={() => setOpened(false)}>
        <ProfileForm />
      </Drawer>
    </>
  );
}
```
