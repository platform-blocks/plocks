# Dialog

The Dialog component presents content above the app, supporting focus trapping, scroll locking, and multiple presentation styles (modal, confirmation, bottom sheet).

## Metadata

- Import: `import { Dialog } from '@plocks/ui';`
- Since: 0.1.0
- Tags: modal, dialog, overlay, sheet
- Docs: https://plocks.dev/components/Dialog
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/components/Dialog

## Props

- `opened`: boolean = false — Whether the dialog is shown.
- `variant`: 'modal' | 'bottomsheet' | 'fullscreen' = 'modal' — Presentation style of the dialog. @default 'modal'
- `title`: string | null — Title shown in the header; also the dialog's accessible name.
- `accessibilityLabel`: string — Accessible name when there is no `title`.
- `children` (required): ReactNode — Dialog body content.
- `closable`: boolean = true — Allows the user to close the dialog via the close button, Escape and Android back. @default true
- `backdrop`: boolean = true — Whether to render the dimming backdrop behind the dialog. @default true
- `backdropClosable`: boolean = true — Whether tapping the backdrop should close the dialog. @default true
- `shouldClose`: boolean = false — Triggers the close animation when set to true.
- `onClose`: () => void — Called when the dialog requests to close (after the exit transition).
- `w`: number — Optional explicit width for the dialog content (modal/bottomsheet).
- `h`: number — Optional explicit height for the dialog content.
- `radius`: number — Corner radius for the dialog container (bottom sheet rounds top corners only).
- `style`: StyleProp<ViewStyle> — Style overrides for the dialog body.
- `p`: SpacingValue — Body padding, in every variant. Defaults to 20 (8 on top below a title or the bottom-sheet handle; 0 for `fullscreen`). `p={0}` lets content such as a banner image run edge to edge; `px` / `py` / `pt` / `pb` / `pl` / `pr` set single edges and leave the rest at the default.
- `showHeader`: boolean = true — Whether to paint the header area with the dialog surface. @default true
- `bottomSheetSwipeZone`: 'container' | 'handle' | 'none' = 'container' — Controls which part of the bottom sheet responds to swipe-to-dismiss gestures
- `transitionDuration`: number = 300 — Length of the open/close transition in ms; the built-in timings scale against a 300ms baseline. `0` shows and dismisses the dialog instantly. Always 0 under reduced motion.
- `titleProps`: Omit<TextProps, 'children'> — Override props applied to the title `<Text>` (style, weight, ff, size, color).
- `closeButtonLabel`: string = 'Close dialog' — Accessible label of the close button. @default 'Close dialog'
- `autoFocus`: DialogAutoFocus = false — Where focus lands when the dialog opens. See {@link DialogAutoFocus}.
- `trapFocus`: boolean = true — Keep Tab focus cycling inside the dialog while it is open (web). Focus always returns to the previously focused element when it closes.
- `footer`: ReactNode — Content pinned to the bottom edge of the dialog, usually its actions. Laid out as a row aligned to the end. A direct child `<Dialog.Footer>` does the same. The footer clears the bottom safe-area inset and the on-screen keyboard, and the body above it scrolls.
- `stickyHeader`: boolean = true — Keep the title bar pinned while the body scrolls. `false` lets it scroll away with the content.
- `stickyFooter`: boolean = true — Keep the footer pinned while the body scrolls. `false` puts it at the end of the scrolling content.
- `scrollable`: boolean = false — Put the body of a modal or fullscreen dialog in the dialog's scroll view from the start. By default those variants only get one once there is a footer to pin (or a non-sticky header), and moving the body into it remounts the body; set this when a footer may appear while the dialog is open, so the body keeps its state, scroll position and focus. A bottom sheet always scrolls. Leave it off around content that scrolls itself (a `FlatList`).
- `onBeforeClose`: DialogCloseGuard — Close guard: called before every user-initiated close (close button, Escape, backdrop press, bottom-sheet swipe, Android back) with what asked. Return or resolve `false` to keep the dialog open. While a returned promise is pending, further close attempts are ignored. Descendants can add their own guards with `useDialogCloseGuard`; all must allow. `shouldClose` (a programmatic close) skips the guard unless `shouldCloseGuarded` is set.
- `shouldCloseGuarded`: boolean = false — Run a `shouldClose` request through the close guard too. @default false
- `onCloseDenied`: () => void — Called when a guarded `shouldClose` request was refused, so the owner can reset `shouldClose`.
- `fullScreenBelow`: BreakpointKey | number — Render as the `fullscreen` variant while the viewport is narrower than this theme breakpoint (`'sm'`) or width in px.
- `snapPoints`: ReadonlyArray<DialogSnapPoint> — Bottom sheet: the heights the sheet can rest at — fractions (0–1) of the available height, px (numbers above 1, `'320px'`), `'50%'`, or `'content'`. Dragging settles on the nearest one, taking the release velocity into account; dragging well below the lowest one dismisses the sheet (when `closable`, and through the close guard). The body scrolls only at the tallest snap point; below it a vertical drag moves the sheet.
- `activeSnapPoint`: number — Index into `snapPoints` of the snap point the sheet rests at (controlled).
- `defaultActiveSnapPoint`: number = 0 — Index into `snapPoints` the sheet opens at (uncontrolled). @default 0
- `onActiveSnapPointChange`: (index: number) => void — Called with the index into `snapPoints` when the sheet settles on another snap point.
- `withHandle`: boolean — Bottom sheet: show the drag handle. Defaults to shown whenever the sheet can be dragged (swipe-to-dismiss or snap points). With snap points the handle is focusable on web — Arrow Up / Down (Home / End) move between snap points — and is exposed to screen readers as an adjustable control.
- `handlePosition`: 'inside' | 'outside' = 'inside' — Where the handle sits: `inside` the sheet's top edge, or `outside`, floating just above it on the scrim.
- `handleLabel`: string = 'Resize sheet' — Accessible name of the drag handle when it switches snap points. @default 'Resize sheet'
- `withStackTransform`: boolean — When other dialogs are open on top of this one, keep it visible behind them, scaled down and nudged up a step per dialog above (modal and bottom sheet variants). Defaults to the `DialogProvider`'s `withStackTransform`, else `false`.
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`

Also accepts the shared props — base (`testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `pt` `pr` `pb` `pl` `px` `py`), visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`): https://plocks.dev/llms/guides/shared-props.md

## Sub-components

`import { DialogProvider, DialogRenderer } from '@plocks/ui';`

### DialogProvider

- `children` (required): ReactNode
- `withStackTransform`: boolean = false — Keep dialogs that are covered by a later one mounted and visible behind it, each scaled down and nudged up a step (modal and bottom-sheet variants). Off, only the topmost dialog renders, as before.
- `maxStackDepth`: number = 3 — With `withStackTransform`: how many stacked dialogs stay visible, the top one included. Deeper ones stay mounted but hidden.

### Dialog.Footer

- `children`: ReactNode — Footer content, usually the dialog's actions.
- `style`: StyleProp<ViewStyle> — Style overrides for the footer bar.

`DialogRenderer` has no props interface of its own.

## Related hooks

- `useDialog(): DialogContextValue` — Returns the nearest `DialogProvider`'s full dialog API — the open `dialogs` list plus `openDialog`, `closeDialog`, `removeDialog` and `closeAllDialogs` — and never throws: outside a provider it returns a global bridge that queues calls until one mounts.
- `useDialogApi()` — Returns just the dialog actions (`openDialog`, `closeDialog`, `removeDialog`, `closeAllDialogs`) of the nearest `DialogProvider` without subscribing to the dialog list, so opening a dialog doesn't re-render the caller; outside a provider it returns a bridge that queues calls until one mounts.
- `useDialogs()` — Returns the nearest `DialogProvider`'s open dialogs (`DialogConfig[]`, in the order they were opened) and re-renders when the list changes — for custom dialog renderers and "is anything open?" checks; outside a provider it returns a non-reactive snapshot (empty when none is mounted) instead of throwing.
- `useSimpleDialog()` — Returns one-call dialog helpers — `modal`, `bottomSheet`, `fullScreen` and `confirm` (each returns the new dialog's id) plus `close(id)` and `closeAll()` — for opening common dialogs without building a `DialogConfig`; like `useDialog()` it never throws, but a `DialogProvider` with a `DialogRenderer` inside must be mounted for anything to show.
- `useDialogCloseGuard(guard: DialogCloseGuard | null | undefined): void` — Registers a close guard with the nearest `Dialog` / `Drawer` from any descendant, e.g.

## Types

```ts
export type DialogAutoFocus = boolean | RefObject<DialogFocusable | null>;

export type DialogCloseGuard = (reason: DialogCloseReason) => boolean | Promise<boolean>;

export type DialogSnapPoint = number | string;

export interface DialogFocusable {
  focus?: () => void;
}
```

## Examples

### Basics

Call `openDialog` with `variant: 'modal'` to show a titled dialog and wire action buttons to `closeDialog` when the user makes a choice.

```tsx
import { Block, Button, Row, Text, useDialog } from '@plocks/ui';

export function Demo() {
  const { openDialog, closeDialog } = useDialog();

  const showBasicDialog = () => {
    const dialogId = openDialog({
      variant: 'modal',
      title: 'Basic Dialog',
      content: (
        <Block>
          <Text>This is a basic modal dialog with theme-aware styling.</Text>
          <Row gap="sm" justify="flex-end" mt="sm">
            <Button variant="secondary" onPress={() => closeDialog(dialogId)}>
              Cancel
            </Button>
            <Button variant="filled" onPress={() => closeDialog(dialogId)}>
              OK
            </Button>
          </Row>
        </Block>
      )
    });
  };

  return (
    <Button onPress={showBasicDialog}>Open Basic Dialog</Button>
  );
}
```

### Bottom Sheet

Switch the dialog `variant` to `'bottomsheet'` to get swipe-to-dismiss behavior and retain full control with `closeDialog` handlers.

```tsx
import { Block, Button, Text, useDialog } from '@plocks/ui';

export function Demo() {
  const { openDialog, closeDialog } = useDialog();

  const showBottomSheetDialog = () => {
    const dialogId = openDialog({
      variant: 'bottomsheet',
      content: (
        <Block>
          <Text>This dialog slides up from the bottom with theme-aware styling.</Text>
          <Button variant="subtle" onPress={() => closeDialog(dialogId)}>
            Close
          </Button>
        </Block>
      )
    });
  };

  return (
    <Button onPress={showBottomSheetDialog}>Open Bottom Sheet</Button>
  );
}
```

### Variants

Open the modal, bottom sheet, and fullscreen presentations to compare their placement and dismissal.

```tsx
import { Button, Row, Text, useDialog } from '@plocks/ui';

const variants = ['modal', 'bottomsheet', 'fullscreen'] as const;

export function Demo() {
  const { openDialog } = useDialog();
  return (
    <Row gap="sm" wrap="wrap">
      {variants.map(variant => (
        <Button key={variant} variant="light" onPress={() => openDialog({
          variant,
          title: `${variant} dialog`,
          content: <Text>Dialog content in the {variant} presentation.</Text>,
        })}>
          Open {variant}
        </Button>
      ))}
    </Row>
  );
}
```

### Scrolling bottom sheet

Content taller than the screen scrolls inside the sheet. Swiping down only dismisses once the content is scrolled back to the top.

```tsx
import { Button, Column, Text, useDialog } from '@plocks/ui';

const items = Array.from({ length: 40 }, (_, index) => `Item ${index + 1}`);

export function Demo() {
  const { openDialog } = useDialog();

  const showScrollingSheet = () => {
    openDialog({
      variant: 'bottomsheet',
      title: 'Items',
      content: (
        <Column gap="md">
          {items.map((item) => (
            <Text key={item}>{item}</Text>
          ))}
        </Column>
      )
    });
  };

  return (
    <Button onPress={showScrollingSheet}>Open Scrolling Sheet</Button>
  );
}
```

### Confirmation

Pair `variant: 'modal'` with a destructive button (`color="error"`) to confirm irreversible actions before calling your business logic.

```tsx
import { Block, Button, Row, Text, useDialog } from '@plocks/ui';

export function Demo() {
  const { openDialog, closeDialog } = useDialog();

  const showConfirmationDialog = () => {
    const dialogId = openDialog({
      variant: 'modal',
      title: 'Confirm Action',
      content: (
        <Block>
          <Text>Are you sure you want to delete this item?</Text>
          <Text size="sm" c="secondary">
            This action cannot be undone.
          </Text>
          <Row gap="sm" justify="flex-end" mt="sm">
            <Button variant="subtle" onPress={() => closeDialog(dialogId)}>
              Cancel
            </Button>
            <Button variant="filled" color="error" onPress={() => closeDialog(dialogId)}>
              Delete
            </Button>
          </Row>
        </Block>
      )
    });
  };

  return (
    <Button onPress={showConfirmationDialog}>Show Confirmation</Button>
  );
}
```

### Body Padding

`p` sets the body padding in every variant. `p={0}` lets content such as a banner run edge to edge; `px`, `py`, `pt`, `pb`, `pl` and `pr` change single edges and keep the default on the rest.

```tsx
import { useState } from 'react';
import { Block, Button, Dialog, Text } from '@plocks/ui';

export function Demo() {
  const [opened, setOpened] = useState(false);
  return (
    <>
      <Button onPress={() => setOpened(true)}>Open profile</Button>
      <Dialog
        opened={opened}
        variant="bottomsheet"
        accessibilityLabel="Profile"
        p={0}
        onClose={() => setOpened(false)}
      >
        <Block h={120} bg="primary" />
        <Block p="lg">
          <Text fw="600">Ada Lovelace</Text>
        </Block>
      </Dialog>
    </>
  );
}
```

### Form Dialog

Embed inputs in the dialog `content`, collect values via controlled callbacks, and validate before resolving the promise or calling `closeDialog`.

```tsx
import { useRef } from 'react';
import { TextInput } from 'react-native';

import { Block, Button, Input, Row, useDialog } from '@plocks/ui';

export function Demo() {
  const { openDialog, closeDialog } = useDialog();
  const nameRef = useRef<TextInput>(null);

  const showFormDialog = () => {
    const formData = { name: '', email: '' };

    const dialogId = openDialog({
      variant: 'modal',
      title: 'Create Account',
      // Focus the name field once the open transition settles. `autoFocus: true`
      // picks the first focusable field automatically, but only on web — a ref
      // works on every platform.
      autoFocus: nameRef,
      content: (
        <Block>
          <Input
            inputRef={nameRef}
            placeholder="Your name"
            label="Name"
            onChangeText={(text) => {
              formData.name = text;
            }}
          />

          <Input
            placeholder="your@email.com"
            label="Email"
            keyboardType="email-address"
            onChangeText={(text) => {
              formData.email = text;
            }}
          />

          <Row gap="sm" justify="flex-end" mt="sm">
            <Button variant="secondary" onPress={() => closeDialog(dialogId)}>
              Cancel
            </Button>
            <Button
              variant="filled"
              onPress={() => {
                if (!formData.name || !formData.email) return;
                closeDialog(dialogId);
              }}
            >
              Create account
            </Button>
          </Row>
        </Block>
      )
    });
  };

  return (
    <Button onPress={showFormDialog}>Open Form Dialog</Button>
  );
}
```

### Title customization

`titleProps` accepts any `<Text>` props (`ff`, `fw`, `lts`, `tt`, `size`, `c`, `style`) and applies them to the dialog header without changing the rest of the chrome. The same prop is also accepted by `openDialog({ titleProps })` for imperative dialogs.

```tsx
import { Block, Button, Text, useDialog, type DialogConfig } from '@plocks/ui';

export function Demo() {
  const { openDialog } = useDialog();

  const open = (titleProps: DialogConfig['titleProps']) => {
    openDialog({
      variant: 'modal',
      title: 'Welcome aboard',
      titleProps,
      content: <Text>Dialog title styled via `titleProps`.</Text>,
    });
  };

  return (
    <Block>
      <Button onPress={() => open(undefined)}>Default</Button>
      <Button
        onPress={() =>
          open({
            tt: 'uppercase',
            lts: 1.5,
            fw: '700',
            size: 'sm',
          })
        }
      >
        Uppercase tracked
      </Button>
      <Button
        onPress={() =>
          open({
            ff: 'Georgia, serif',
            size: 'xl',
            fw: '600',
          })
        }
      >
        Serif headline
      </Button>
      <Button
        onPress={() =>
          open({
            c: 'primary',
            fw: '700',
            ff: 'monospace',
          })
        }
      >
        Brand-coloured monospace
      </Button>
    </Block>
  );
}
```

### Close guard

`onBeforeClose` runs before the close button, Escape, a backdrop press, a swipe or Android back closes the dialog; return or resolve `false` to keep it open. Descendants can register their own guard with `useDialogCloseGuard`.

```tsx
import { useState } from 'react';

import { Button, Dialog, Input, Text } from '@plocks/ui';

export function Demo() {
  const [opened, setOpened] = useState(false);
  const [draft, setDraft] = useState('');
  const [confirming, setConfirming] = useState(false);

  const discard = () => {
    setDraft('');
    setConfirming(false);
    setOpened(false);
  };

  // Refuse the close while there is unsaved text, and ask instead.
  const guard = () => {
    if (!draft) return true;
    setConfirming(true);
    return false;
  };

  return (
    <>
      <Button onPress={() => setOpened(true)}>Write a note</Button>
      <Dialog opened={opened} title="New note" onBeforeClose={guard} onClose={discard}>
        <Input label="Note" value={draft} onChangeText={setDraft} />
        <Dialog.Footer>
          {confirming ? (
            <>
              <Text>Discard this note?</Text>
              <Button variant="secondary" onPress={() => setConfirming(false)}>Keep editing</Button>
              <Button color="error" onPress={discard}>Discard</Button>
            </>
          ) : (
            <Button onPress={discard}>Save</Button>
          )}
        </Dialog.Footer>
      </Dialog>
    </>
  );
}
```

### Sticky footer

A `Dialog.Footer` child (or the `footer` prop) stays pinned to the bottom edge while the body scrolls. `stickyFooter={false}` and `stickyHeader={false}` let either scroll away with the content.

```tsx
import { useState } from 'react';

import { Button, Dialog, Text } from '@plocks/ui';

const PARAGRAPHS = Array.from({ length: 12 }, (_, index) => `Clause ${index + 1}. You agree to keep scrolling until the end.`);

export function Demo() {
  const [opened, setOpened] = useState(false);
  const close = () => setOpened(false);

  return (
    <>
      <Button onPress={() => setOpened(true)}>Read the terms</Button>
      <Dialog opened={opened} title="Terms of service" h={420} onClose={close}>
        {PARAGRAPHS.map((paragraph) => (
          <Text key={paragraph} mb="sm">{paragraph}</Text>
        ))}
        <Dialog.Footer>
          <Button variant="secondary" onPress={close}>Decline</Button>
          <Button onPress={close}>Accept</Button>
        </Dialog.Footer>
      </Dialog>
    </>
  );
}
```

### Snap points

`snapPoints` gives a bottom sheet resting heights: drag it (or focus the handle and press Arrow Up / Down) to move between them, and drag below the lowest one to dismiss. The body scrolls once the sheet is at its tallest point.

```tsx
import { useState } from 'react';

import { Button, Dialog, Text } from '@plocks/ui';

const STOPS = Array.from({ length: 16 }, (_, index) => `Stop ${index + 1}`);

export function Demo() {
  const [opened, setOpened] = useState(false);
  const [snap, setSnap] = useState(0);

  return (
    <>
      <Button onPress={() => setOpened(true)}>Show route</Button>
      <Dialog
        opened={opened}
        variant="bottomsheet"
        title="Route"
        snapPoints={[0.3, 0.6, 1]}
        activeSnapPoint={snap}
        onActiveSnapPointChange={setSnap}
        onClose={() => setOpened(false)}
      >
        {STOPS.map((stop) => (
          <Text key={stop} mb="sm">{stop}</Text>
        ))}
      </Dialog>
    </>
  );
}
```

### Stacking

With `withStackTransform` on the `DialogProvider`, dialogs opened on top of one another stay mounted and step back behind the newest one; `maxStackDepth` caps how many remain visible. Escape, back and backdrop presses only reach the top dialog.

```tsx
import { Button, DialogProvider, DialogRenderer, Text, useDialog } from '@plocks/ui';

function OpenButton({ level }: { level: number }) {
  const { openDialog } = useDialog();

  return (
    <Button
      onPress={() => openDialog({
        variant: 'modal',
        title: `Dialog ${level}`,
        content: (
          <>
            <Text mb="sm">Dialogs underneath step back instead of disappearing.</Text>
            <OpenButton level={level + 1} />
          </>
        ),
      })}
    >
      {level === 1 ? 'Open dialog' : 'Open another'}
    </Button>
  );
}

export function Demo() {
  return (
    <DialogProvider withStackTransform maxStackDepth={3}>
      <OpenButton level={1} />
      <DialogRenderer />
    </DialogProvider>
  );
}
```

### Fullscreen below a breakpoint

`fullScreenBelow` takes a theme breakpoint or a px width and renders the dialog as the fullscreen variant while the viewport is narrower.

```tsx
import { useState } from 'react';

import { Button, Dialog, Text } from '@plocks/ui';

export function Demo() {
  const [opened, setOpened] = useState(false);

  return (
    <>
      <Button onPress={() => setOpened(true)}>Open settings</Button>
      <Dialog opened={opened} title="Settings" fullScreenBelow="sm" onClose={() => setOpened(false)}>
        <Text>A centered modal on wide screens, fullscreen on phones.</Text>
      </Dialog>
    </>
  );
}
```
