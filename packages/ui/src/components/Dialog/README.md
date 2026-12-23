# Dialog System

A unified dialog system for React Native with support for modals, bottom sheets, and full-screen overlays.

## Features

- **Three variants**: Modal, Bottom Sheet, and Full Screen
- **Consistent API**: Same props and behavior across all variants
- **Animations**: Smooth enter/exit animations with platform-optimized performance
- **Accessibility**: Full keyboard navigation, screen reader support, and focus management
- **Dismissal options**: Backdrop click, swipe gestures, escape key, and programmatic control
- **Nested dialogs**: Support for stacking multiple dialogs
- **Context-based**: Easy state management with React Context

## Basic Usage

### 1. Setup the Provider

Wrap your app with `DialogProvider` and add `DialogRenderer`:

```tsx
import { DialogProvider, DialogRenderer } from '@plocks/ui';

function App() {
  return (
    <DialogProvider>
      <YourApp />
      <DialogRenderer />
    </DialogProvider>
  );
}
```

### 2. Use the Dialog Hook

```tsx
import { useDialog, Button, Text } from '@plocks/ui';

function MyComponent() {
  const { openDialog } = useDialog();

  const handleOpen = () => {
    openDialog({
      variant: 'modal',
      title: 'Hello!',
      content: <Text>This is a modal dialog.</Text>
    });
  };

  return <Button title="Open Dialog" onPress={handleOpen} />;
}
```

## Dialog Variants

### Modal
Centers the dialog on screen with a backdrop. Perfect for confirmations and forms.

```tsx
openDialog({
  variant: 'modal',
  title: 'Confirm Action',
  content: <Text>Are you sure?</Text>,
  width: 400, // Optional custom width
  height: 300, // Optional custom height
});
```

**Features:**
- Centered positioning
- Backdrop with blur/dark overlay
- Rounded corners
- Scale animation
- Click outside to close
- Escape key to close

### Bottom Sheet
Slides up from the bottom of the screen. Great for mobile-first actions and menus.

```tsx
openDialog({
  variant: 'bottomsheet',
  title: 'Choose Action',
  content: (
    <View>
      <Button title="Option 1" onPress={() => {}} />
      <Button title="Option 2" onPress={() => {}} />
    </View>
  ),
});
```

**Features:**
- Slides from bottom with spring animation
- Rounded top corners for modern look
- Prominent drag handle for gesture affordance
- **Enhanced gesture support:**
  - Swipe down anywhere on the sheet to dismiss
  - Smart velocity detection for quick flicks
  - Rubber band effect when dragging
  - Dismissal threshold at 1/3 screen height
  - Smooth snap-back animation if not dismissed
  - Interrupted gesture handling
- Native mobile feel optimized for touch interfaces
- Backdrop dismiss still available

**Body padding:** the body is padded 20px in the modal and bottom-sheet variants
(8px on top below a title or the drag handle) and not at all in fullscreen. Pass
`p` to change it in any variant — `p={0}` lets a banner or image run edge to
edge — or `px` / `py` / `pt` / `pb` / `pl` / `pr` for single edges:

```tsx
<Dialog opened={opened} variant="bottomsheet" p={0} accessibilityLabel="Profile" onClose={close}>
  <ProfileBanner />
</Dialog>
```

### Full Screen
Takes up the entire screen. Ideal for complex forms and detailed views.

```tsx
openDialog({
  variant: 'fullscreen',
  title: 'Settings',
  content: <SettingsForm />,
  backdrop: false, // No backdrop for fullscreen
});
```

**Features:**
- Full screen coverage
- No backdrop
- Safe area handling
- Perfect for complex UIs

## Advanced Usage

### Simple Dialog Hook

For common patterns, use `useSimpleDialog`:

```tsx
import { useSimpleDialog } from '@plocks/ui';

function MyComponent() {
  const dialog = useSimpleDialog();

  const showConfirm = () => {
    dialog.confirm('Delete this item?', {
      onConfirm: () => console.log('Deleted'),
      onCancel: () => console.log('Cancelled'),
    });
  };

  return <Button title="Delete" onPress={showConfirm} />;
}
```

### Nested Dialogs

The system automatically handles dialog stacking:

```tsx
const openFirstDialog = () => {
  openDialog({
    variant: 'modal',
    title: 'First Dialog',
    content: (
      <Button 
        title="Open Second Dialog"
        onPress={() => openDialog({
          variant: 'modal',
          title: 'Second Dialog',
          content: <Text>Nested dialog!</Text>
        })}
      />
    ),
  });
};
```

### Sticky Footer

Pass `footer`, or put a `<Dialog.Footer>` directly inside the dialog, to pin
actions to the bottom edge while the body scrolls. The footer is a row aligned
to the end, clears the bottom safe-area inset, and on iOS and mobile web the
dialog moves above the on-screen keyboard (Android resizes the window itself).

```tsx
<Dialog opened={opened} title="Terms" h={420} onClose={close}>
  <LongText />
  <Dialog.Footer>
    <Button variant="secondary" onPress={close}>Decline</Button>
    <Button onPress={close}>Accept</Button>
  </Dialog.Footer>
</Dialog>
```

`stickyFooter={false}` puts the footer at the end of the scrolling content;
`stickyHeader={false}` lets the title bar scroll away too. `Dialog.Footer` is
picked up as a direct child (fragments are looked through).

The footer can come and go while the dialog is open
(`{dirty && <Dialog.Footer>…</Dialog.Footer>}`, or a `footer` prop that turns
`undefined`): in a bottom sheet and in a `Drawer` the body keeps its state,
scroll position and focus. A modal or fullscreen dialog only puts its body in a
scroll view once there is a footer (or a non-sticky header), so plain dialogs
lay out as they always have, and that first move remounts the body. Pass
`scrollable` when a footer may appear later: the body is in the scroll view
from the start and never remounts. Either way, once the body is in the scroll
view it stays there until the dialog closes, so removing a footer never
remounts it.

### Close Guard

`onBeforeClose(reason)` runs before every user-initiated close and may return
or resolve `false` to keep the dialog open. `reason` is `'close-button'`,
`'escape-key'`, `'backdrop-press'`, `'swipe'` or `'back-button'`. While a
returned promise is pending, further close attempts are ignored; a refused
swipe springs the bottom sheet back.

```tsx
<Dialog opened={opened} title="Edit" onBeforeClose={() => !dirty || confirmDiscard()} onClose={close}>
  <Form />
</Dialog>
```

Any descendant can add its own guard; every guard must allow the close:

```tsx
function Form() {
  useDialogCloseGuard(dirty ? () => confirmDiscard() : null);
  // ...
}
```

Programmatic closes bypass the guard: `closeDialog(id)` (and `close(id)` from
`useSimpleDialog`, and the `shouldClose` prop) close the dialog without asking,
because the owner calling it has already decided. Pass `{ guarded: true }` —
`closeDialog(id, { guarded: true })` — to run the guards first, with reason
`'programmatic'`; a refusal leaves the dialog open. Setting `opened={false}` on
a declarative `<Dialog>` always closes it.

### Snap Points

Give a bottom sheet resting heights with `snapPoints`: fractions (0–1) of the
available height, px (numbers above 1 or `'320px'`), `'50%'`, or `'content'`.
`activeSnapPoint` / `defaultActiveSnapPoint` / `onActiveSnapPointChange` work
with the *index* into `snapPoints`.

```tsx
<Dialog opened={opened} variant="bottomsheet" snapPoints={[0.3, 0.6, 1]} onClose={close}>
  <Route />
</Dialog>
```

- A release settles on the nearest snap point, projected along the release
  velocity. Dragging well below the lowest one dismisses the sheet (through
  the close guard) when it is `closable`.
- The body scrolls only at the tallest snap point; there, pulling down from
  the top of the content drags the sheet. Below it, any vertical drag moves
  the sheet. `bottomSheetSwipeZone="handle"` restricts dragging to the handle.
- The handle (`withHandle`, `handlePosition="inside" | "outside"`) is focusable
  on web — Arrow Up / Down, Home and End move between snap points — and is an
  adjustable control with a percentage value for screen readers.
- A pinned footer stays on the visible bottom edge at every snap point.

### Stacking

By default `DialogRenderer` shows only the most recently opened dialog; the
ones under it unmount until it closes. `<DialogProvider withStackTransform>`
keeps them mounted and visible behind the top one, each scaled down and nudged
up a step; `maxStackDepth` (default 3) is how many stay visible. Nested
`<Dialog>` elements opt in with their own `withStackTransform` prop. Either
way only the topmost dialog receives Escape, Android back and backdrop presses.
The fullscreen variant is never transformed.

### Fullscreen Below a Breakpoint

`fullScreenBelow="sm"` (a theme breakpoint, or a px width) renders the dialog
as the `fullscreen` variant while the viewport is narrower.

### Custom Animations

Control animation duration:

```tsx
<Dialog
  opened={opened}
  variant="modal"
  transitionDuration={300} // Custom duration in ms (0 = instant; always 0 under reduced motion)
  // ... other props
/>
```

## API Reference

### DialogProvider Props

| Prop | Type | Description |
|------|------|-------------|
| children | ReactNode | Your app content |
| withStackTransform | boolean | Keep covered dialogs visible behind the top one (default `false`) |
| maxStackDepth | number | How many stacked dialogs stay visible (default `3`) |

### useDialog Hook

Returns an object with:

| Method | Type | Description |
|--------|------|-------------|
| openDialog | (config: DialogConfig) => string | Opens a dialog, returns dialog ID |
| closeDialog | (id: string, options?: { guarded?: boolean }) => void | Closes a specific dialog; skips its close guard unless `guarded` |
| closeAllDialogs | () => void | Closes all open dialogs |
| dialogs | DialogConfig[] | Array of currently open dialogs |

### DialogConfig

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| variant | 'modal' \| 'bottomsheet' \| 'fullscreen' | 'modal' | Dialog variant |
| content | ReactNode | - | Dialog content |
| title | string | - | Dialog title |
| closable | boolean | true | Whether dialog can be closed |
| backdrop | boolean | true | Whether to show backdrop |
| backdropClosable | boolean | true | Whether backdrop click closes dialog |
| onClose | () => void | - | Callback when dialog closes |
| w | number | - | Custom width (modal / bottom sheet) |
| h | number | - | Custom height |
| p | SpacingValue | 20 | Body padding (`0` for edge-to-edge content) |
| footer | ReactNode | - | Content pinned to the bottom edge |
| stickyHeader / stickyFooter | boolean | true | Keep the header / footer pinned while the body scrolls |
| scrollable | boolean | false | Put a modal / fullscreen body in the scroll view from the start, so a footer added later does not remount it |
| onBeforeClose | (reason) => boolean \| Promise<boolean> | - | Close guard for user-initiated closes |
| fullScreenBelow | breakpoint \| number | - | Render fullscreen below this width |
| snapPoints | Array<number \| string> | - | Bottom-sheet resting heights |
| activeSnapPoint / defaultActiveSnapPoint | number | 0 | Index into `snapPoints` |
| onActiveSnapPointChange | (index: number) => void | - | Called when the sheet settles on another snap point |
| withHandle | boolean | - | Show the bottom-sheet handle |
| handlePosition | 'inside' \| 'outside' | 'inside' | Where the handle sits |

### useSimpleDialog Hook

Returns an object with:

| Method | Type | Description |
|--------|------|-------------|
| modal | (content, options?) => string | Opens a modal dialog |
| bottomSheet | (content, options?) => string | Opens a bottom sheet |
| fullScreen | (content, options?) => string | Opens a full screen dialog |
| confirm | (message, options?) => string | Opens a confirmation dialog |
| close | (id: string) => void | Closes a specific dialog |
| closeAll | () => void | Closes all dialogs |

## Accessibility

The Dialog system includes:

- **Focus management**: Focus moves into the dialog on open (the dialog itself, the first field with `autoFocus`, or a ref) and returns to the opener on close
- **Focus trapping**: Keeps focus within the dialog
- **Screen reader support**: Proper ARIA attributes
- **Keyboard navigation**: Escape key, tab navigation
- **Reduced motion**: Respects system accessibility preferences

## Platform Considerations

### iOS/Android
- Bottom sheets use native-like slide animations
- Automatic safe area handling
- Hardware back button support (Android)
- Swipe gestures for dismissal

### Web
- Escape key support
- Focus management
- Proper semantic HTML when possible
- Backdrop click handling

## Best Practices

1. **Use appropriate variants**:
   - Modal: Confirmations, small forms
   - Bottom Sheet: Action menus, quick selections
   - Full Screen: Complex forms, settings

2. **Provide clear exit paths**:
   - Always allow backdrop/escape dismissal for non-critical dialogs
   - Include explicit close buttons for important actions

3. **Keep content focused**:
   - Use dialogs for specific tasks
   - Avoid complex navigation within dialogs

4. **Test on all platforms**:
   - Verify animations and gestures work correctly
   - Test keyboard navigation and screen readers

## Examples

See the Dialog examples in the plocks documentation for live demonstrations of all variants and features.
