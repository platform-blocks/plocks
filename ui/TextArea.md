# TextArea

The TextArea component provides a multi-line text input with support for auto-resizing, character counting, validation states, and flexible sizing options.

## Metadata

- Import: `import { TextArea } from '@plocks/ui';`
- Since: 0.1.0
- Tags: input, textarea, multiline, text, form, validation
- Docs: https://plocks.dev/components/TextArea
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/components/TextArea

## Props

- `id`: string — Id of the TextInput; label/error ids derive from it. Generated when omitted.
- `rows`: number — Number of visible text rows (default 3).
- `minRows`: number — Minimum number of rows while `autoResize` is on.
- `maxRows`: number — Maximum number of rows while `autoResize` is on (then it scrolls).
- `autoResize`: boolean — Grow and shrink with the content, between `minRows` and `maxRows`.
- `maxLength`: number — Character limit
- `showCharCounter`: boolean — Show a `count/maxLength` counter under the field (needs `maxLength`).
- `bottomSection`: ReactNode = undefined — Content inside the field frame, under the text: a character counter, a toolbar, attachments. Pressing its empty space focuses the text area.
- `bottomSectionPointerEvents`: 'none' | 'auto' = 'auto' — `'auto'`: controls in `bottomSection` take presses and only its empty space focuses the text area. `'none'`: the section is display-only and a press anywhere on it focuses the text area.
- `h`: number — Fixed height of the text box in px (overrides `rows`, and the fill from `flex`). Sizes the box, not the root.
- `flex`: number — Flex factor: the field fills its parent's height (in a column) and the text box takes whatever the label and footer leave, instead of sizing to `rows`.
- `focused`: boolean — Force the focused look regardless of real focus (`false` keeps the ring off).
- `resize`: 'none' | 'vertical' | 'horizontal' | 'both' — Whether the user may resize the field (web only; CSS `resize`). Default `'none'`.
- `textInputProps`: ExtendedTextInputProps — Additional TextInput props. `onFocus` / `onBlur` here receive the native event.
- `autoCapitalize`: RNTextInputProps['autoCapitalize'] — Text auto-capitalization behavior
- `autoCorrect`: boolean — Whether to enable auto-correct
- `autoFocus`: boolean — Whether to auto-focus on mount
- `returnKeyType`: RNTextInputProps['returnKeyType'] — Return key type for soft keyboard
- `blurOnSubmit`: boolean — Whether to blur on submit
- `selectTextOnFocus`: boolean — Select all text on focus
- `textContentType`: RNTextInputProps['textContentType'] — iOS text content type for autofill
- `textAlign`: RNTextInputProps['textAlign'] — Text alignment
- `spellCheck`: boolean — Whether spell check is enabled
- `inputMode`: RNTextInputProps['inputMode'] — Input mode (modern alternative to keyboardType)
- `enterKeyHint`: RNTextInputProps['enterKeyHint'] — Enter key hint
- `selectionColor`: string — Color of the text selection handles and highlight
- `showSoftInputOnFocus`: boolean — Whether to show the soft keyboard on focus
- `editable`: boolean — Passthrough to the TextInput. Prefer `readOnly`; `editable={false}` behaves the same.
- `scrollEnabled`: boolean — Whether the text scrolls inside the field (defaults to `!autoResize`).
- `w`: DimensionProp — Width
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`
- `styles`: StylesProp<Slot, Props> — Style overrides for the component's named parts. Applied after the component's own styles, and after `theme.components[name].styles`.

Also accepts the shared props — field (`label` `description` `error` `success` `helperText` `required` `withAsterisk` `disabled` `readOnly` `size` `radius` `variant` `name` `accessibilityLabel` `accessibilityHint` `keyboardFocusId` `labelProps` `descriptionProps` `onFocus` `onBlur`), text field (`value` `defaultValue` `onChangeText` `placeholder` `placeholderTextColor` `clearable` `clearButtonLabel` `onClear` `startSection` `endSection` `startSectionProps` `endSectionProps`), base (`style` `testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`), sizing (`fullWidth`), visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`), disclaimer (`disclaimer` `disclaimerProps`): https://plocks.dev/llms/guides/shared-props.md

## Examples

### Basics

A controlled `TextArea` with a `label` and `description`; `rows` sets how many lines it shows before scrolling.

```tsx
import { useState } from 'react';

import { Block, TextArea } from '@plocks/ui';

export function Demo() {
  const [value, setValue] = useState('');

  return (
    <Block fullWidth>
      <TextArea
        label="Message"
        placeholder="Enter your message"
        value={value}
        onChangeText={setValue}
        description="Provide helpful context for your request."
        rows={4}
        fullWidth
      />
    </Block>
  );
}
```

### Features

Showcases auto-resize, character counting, validation, disabled, and required helper scenarios.

```tsx
import { useState } from 'react';

import { Block, TextArea } from '@plocks/ui';

export function Demo() {
  const [autoResizeValue, setAutoResizeValue] = useState(
    'Type more text to see auto-resize in action...\n\nAdd multiple lines to watch the text area grow and shrink with content.'
  );
  const [counterValue, setCounterValue] = useState('');
  const [errorValue, setErrorValue] = useState('');

  return (
    <Block fullWidth>
      <TextArea
        label="Auto-resize message"
        placeholder="Adjusts height between two and six rows based on content."
        value={autoResizeValue}
        onChangeText={setAutoResizeValue}
        autoResize
        minRows={2}
        maxRows={6}
        fullWidth
      />

      <TextArea
        label="Support message"
        placeholder="Type to see the counter (max 100 characters)"
        value={counterValue}
        onChangeText={setCounterValue}
        maxLength={100}
        showCharCounter
        rows={3}
        fullWidth
      />

      <TextArea
        label="Required response"
        placeholder="This field cannot be empty"
        value={errorValue}
        onChangeText={setErrorValue}
        error={errorValue.length > 0 ? undefined : 'A response is required before submission.'}
        required
        rows={3}
        fullWidth
      />

      <TextArea
        label="Disabled text area"
        placeholder="Disabled state"
        value="This text area is disabled and cannot be edited."
        disabled
        rows={2}
        fullWidth
      />

      <TextArea
        label="Required with helper"
        placeholder="Add details"
        required
        rows={2}
        helperText="Required fields display an asterisk and supporting guidance."
        fullWidth
      />
    </Block>
  );
}
```

### Variants

Compare the default, filled, outline, and unstyled field shells on TextArea.

```tsx
import { Column, TextArea } from '@plocks/ui';

const variants = ['default', 'filled', 'outline', 'unstyled'] as const;

export function Demo() {
  return (
    <Column gap="md" fullWidth>
      {variants.map(variant => (
        <TextArea key={variant} variant={variant} label={`${variant} variant`} placeholder="Write a note" rows={2} />
      ))}
    </Column>
  );
}
```

### Bottom section

`bottomSection` renders content inside the field frame under the text, such as a counter or a toolbar. Pressing its empty space focuses the text area; `bottomSectionPointerEvents="none"` makes the whole section display-only.

```tsx
import { useState } from 'react';

import { Text, TextArea } from '@plocks/ui';

const LIMIT = 200;

export function Demo() {
  const [value, setValue] = useState('');

  return (
    <TextArea
      label="Feedback"
      placeholder="Tell us what you think"
      value={value}
      onChangeText={setValue}
      maxLength={LIMIT}
      rows={3}
      fullWidth
      bottomSectionPointerEvents="none"
      bottomSection={
        <Text size="xs" c="secondary" ta="right">
          {value.length} / {LIMIT}
        </Text>
      }
    />
  );
}
```

### Sizes

Walks the full `size` scale, `xs` through `3xl`, so the field matches the surrounding form density.

```tsx
import { Block, Text, TextArea } from '@plocks/ui';

const SIZES = ['xs', 'sm', 'md', 'lg', 'xl', '2xl', '3xl'] as const;

export function Demo() {
  return (
    <Block fullWidth>
      {SIZES.map((size) => (
        <Block key={size} fullWidth>
          <Text variant="small" c="secondary">{size}</Text>
          <TextArea size={size} rows={3} placeholder="Write a message" fullWidth />
        </Block>
      ))}
    </Block>
  );
}
```

### Fill height

`flex` makes the text box take the height its parent leaves, instead of sizing to `rows`. `h` fixes the box height instead.

```tsx
import { Column, TextArea } from '@plocks/ui';

export function Demo() {
  return (
    <Column h={320} fullWidth>
      <TextArea flex={1} label="Message" placeholder="Write a message" fullWidth />
    </Column>
  );
}
```

### Validation

Validate on submit and pass the message to `error`: it replaces the `helperText` and marks the field invalid until the user edits it again.

```tsx
import { useState } from 'react';

import { Block, Button, TextArea } from '@plocks/ui';

export function Demo() {
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState<string>();

  const handleSubmit = () => {
    if (!feedback.trim()) {
      setError('Feedback is required.');
    } else if (feedback.trim().length < 10) {
      setError('Feedback must be at least 10 characters.');
    }
  };

  return (
    <Block fullWidth>
      <TextArea
        label="Feedback"
        placeholder="Share your thoughts (minimum 10 characters)"
        value={feedback}
        onChangeText={(value) => {
          setFeedback(value);
          setError(undefined);
        }}
        error={error}
        required
        rows={4}
        helperText="Tell us what went well and what could improve."
        fullWidth
      />
      <Button variant="filled" onPress={handleSubmit}>
        Submit feedback
      </Button>
    </Block>
  );
}
```

### Styles API

`styles` targets the text area's named parts: `root`, `label`, `description`, `error`, `helperText`, `frame`, `input`, `startSection`, `endSection`, `bottomSection` and `counter`. Set the same object on `theme.components.TextArea.styles` to restyle every text area.

```tsx
import { TextArea } from '@plocks/ui';

export function Demo() {
  return (
    <TextArea
      label="Flight log"
      placeholder="Describe the mission"
      maxLength={120}
      showCharCounter
      styles={{
        label: { textTransform: 'uppercase', letterSpacing: 1 },
        frame: { borderWidth: 2, borderStyle: 'dashed' },
        counter: { fontStyle: 'italic' },
      }}
    />
  );
}
```
