# Editable

Editable shows text that turns into a text field in place when pressed, then commits or reverts the change.

## Metadata

- Import: `import { Editable } from '@plocks/ui';`
- Since: 0.5.0
- Tags: editable, inline-edit, input, text, rename
- Docs: https://plocks.dev/components/Editable
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/components/Editable

## Props

- `value`: string — The text (controlled). While editing this is the draft: `onChange` fires on every keystroke.
- `defaultValue`: string = '' — Initial text (uncontrolled). @default ''
- `onChange`: (value: string) => void — Called with the draft on every change — and with the previous text when an edit is cancelled.
- `onSubmit`: (value: string) => void — Called with the text when the edit is committed (Enter, the submit trigger, or blur with `submitOnBlur`).
- `onCancel`: () => void — Called when the edit is abandoned (Escape, the cancel trigger, or blur without `submitOnBlur`). The text is reverted first.
- `editing`: boolean — Whether the input is shown (controlled).
- `defaultEditing`: boolean = false — Start in edit mode (uncontrolled). @default false
- `onEditingChange`: (editing: boolean) => void — Called when edit mode starts or ends.
- `activationMode`: 'press' | 'doublePress' | 'focus' | 'none' = 'press' — What starts editing: a press on the preview, two presses in quick succession, the preview receiving keyboard focus (web; a press elsewhere), or nothing but `Editable.EditTrigger`. On web the preview also starts editing with Enter or Space in every mode except `'none'`.
- `submitOnBlur`: boolean = true — Commit the draft when the input loses focus; when `false`, blur cancels instead. @default true
- `selectAllOnFocus`: boolean = false — Select the whole text when editing starts. @default false
- `placeholder`: string — Shown, muted, in the preview and the input while the text is empty.
- `disabled`: boolean = false — Not editable and dimmed. @default false
- `readOnly`: boolean = false — Not editable, but shown at full strength. @default false
- `multiline`: boolean = false — Edit in a multi-line input: Enter inserts a line break and Cmd/Ctrl+Enter submits (web and hardware keyboards; elsewhere use a submit trigger or blur).
- `size`: SizeValue = 'md' — Font size of the preview and the input: a size token or px. @default 'md'
- `fw`: 'normal' | 'medium' | 'semibold' | 'bold' | TextStyle['fontWeight'] — Font weight of the preview and the input.
- `ff`: string — Font family of the preview and the input.
- `accessibilityLabel`: string — Accessible name of the input ("Document title").
- `children`: React.ReactNode — Compound parts. Without children the root renders `Editable.Preview` and `Editable.Input`.
- `w`: DimensionProp — Width
- `h`: DimensionProp — Height
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`

Also accepts the shared props — base (`style` `testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`), visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`): https://plocks.dev/llms/guides/shared-props.md

## Sub-components

`import { EditablePreview, EditableInput, EditableControl, EditableEditTrigger, EditableSubmitTrigger, EditableCancelTrigger } from '@plocks/ui';`

### EditablePreview

- `children`: React.ReactNode — Custom display of the value (a formatted version, say). Defaults to the text, or the placeholder when empty.
- `w`: DimensionProp — Width
- `h`: DimensionProp — Height
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`

Plus the `Text` props (`variant` `textRole` `size` `c` `fw` `ta` `lh` `lts` `tt` `fs` `td` `ff` `stroke` `flex` `shrink` `position` `top` `right` `bottom` `left` `as` `selectable` `onLayout` `numberOfLines` `ellipsizeMode` `id` `nativeID`): https://plocks.dev/llms/components/Text.md

Also accepts the shared props — base (`style` `testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`), visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`): https://plocks.dev/llms/guides/shared-props.md

### EditableControl

- `children`: React.ReactNode | ((context: EditableContextValue) => React.ReactNode) — The triggers, or a function of the editable's state returning them. Without children it renders all three default triggers (each shows itself only in the mode it applies to).
- `w`: DimensionProp — Width
- `h`: DimensionProp — Height
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`

Also accepts the shared props — base (`style` `testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`), visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`): https://plocks.dev/llms/guides/shared-props.md

### Editable.Control

- `children`: React.ReactNode | ((context: EditableContextValue) => React.ReactNode) — The triggers, or a function of the editable's state returning them. Without children it renders all three default triggers (each shows itself only in the mode it applies to).
- `w`: DimensionProp — Width
- `h`: DimensionProp — Height
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`

Also accepts the shared props — base (`style` `testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`), visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`): https://plocks.dev/llms/guides/shared-props.md

### Editable.Preview

- `children`: React.ReactNode — Custom display of the value (a formatted version, say). Defaults to the text, or the placeholder when empty.
- `w`: DimensionProp — Width
- `h`: DimensionProp — Height
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`

Plus the `Text` props (`variant` `textRole` `size` `c` `fw` `ta` `lh` `lts` `tt` `fs` `td` `ff` `stroke` `flex` `shrink` `position` `top` `right` `bottom` `left` `as` `selectable` `onLayout` `numberOfLines` `ellipsizeMode` `id` `nativeID`): https://plocks.dev/llms/components/Text.md

Also accepts the shared props — base (`style` `testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`), visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`): https://plocks.dev/llms/guides/shared-props.md

`EditableInput`, `EditableEditTrigger`, `EditableSubmitTrigger`, `EditableCancelTrigger`, `Editable.EditTrigger`, `Editable.Input`, `Editable.SubmitTrigger` have no props interface of their own.

## Related hooks

- `useEditableContext(): EditableContextValue` — The state and actions of the surrounding `Editable`, for custom parts: `const { editing, value, edit, submit, cancel } = useEditableContext()`.

## Types

```ts
export interface EditableContextValue {
  /** The current text — the draft while editing. */
  value: string;
  /** Whether the input is shown. */
  editing: boolean;
  /** `true` when the text is empty (the preview shows the placeholder). */
  isEmpty: boolean;
  disabled: boolean;
  readOnly: boolean;
  multiline: boolean;
  placeholder: string | undefined;
  /** Replaces the draft (calls `onChange`). */
  setValue: (value: string) => void;
  /** Starts editing. No-op while disabled, read-only or already editing. */
  edit: () => void;
  /** Commits the draft and leaves edit mode. No-op when not editing. */
  submit: () => void;
  /** Reverts the draft and leaves edit mode. No-op when not editing. */
  cancel: () => void;
}
```

## Examples

### Basics

Press the text to edit it. Enter or leaving the field commits the change, Escape reverts it.

```tsx
import { useState } from 'react';
import { Editable } from '@plocks/ui';

export function Demo() {
  const [title, setTitle] = useState('Untitled document');

  return (
    <Editable
      value={title}
      onChange={setTitle}
      placeholder="Add a title"
      accessibilityLabel="Document title"
      size="xl"
      fw="semibold"
      w={280}
    />
  );
}
```

### Triggers

`Editable.Control` adds edit, save and cancel buttons. With `activationMode="none"` they are the only way in and out of edit mode.

```tsx
import { Editable } from '@plocks/ui';

export function Demo() {
  return (
    <Editable defaultValue="Quarterly report" activationMode="none" submitOnBlur={false} w={280}>
      <Editable.Preview />
      <Editable.Input />
      <Editable.Control />
    </Editable>
  );
}
```

### Activation Mode

`activationMode` picks the gesture that starts editing. `selectAllOnFocus` selects the text so typing replaces it.

```tsx
import { Editable, Flex } from '@plocks/ui';

export function Demo() {
  return (
    <Flex direction="column" gap="md" w={280}>
      <Editable defaultValue="Press to edit" activationMode="press" />
      <Editable defaultValue="Press twice to edit" activationMode="doublePress" />
      <Editable defaultValue="Focus to edit" activationMode="focus" selectAllOnFocus />
    </Flex>
  );
}
```

### Multiline

With `multiline`, Enter adds a line and Cmd/Ctrl+Enter or the save button commits.

```tsx
import { Editable } from '@plocks/ui';

export function Demo() {
  return (
    <Editable
      multiline
      defaultValue={'Ship the release notes.\nThen update the changelog.'}
      placeholder="Add a description"
      accessibilityLabel="Description"
      w={320}
    >
      <Editable.Preview />
      <Editable.Input />
      <Editable.Control />
    </Editable>
  );
}
```

### Custom Parts

Triggers clone any pressable child, and `useEditableContext` gives custom parts the draft and the edit state.

```tsx
import { Button, Editable, Text, useEditableContext } from '@plocks/ui';

function Counter() {
  const { value, editing } = useEditableContext();
  return editing ? <Text size="xs" c="muted">{value.length}/40</Text> : null;
}

export function Demo() {
  return (
    <Editable defaultValue="Team offsite" activationMode="none" w={320}>
      <Editable.Preview />
      <Editable.Input maxLength={40} />
      <Counter />
      <Editable.EditTrigger>
        <Button size="xs" variant="outline">Rename</Button>
      </Editable.EditTrigger>
      <Editable.SubmitTrigger>
        <Button size="xs">Save</Button>
      </Editable.SubmitTrigger>
    </Editable>
  );
}
```
