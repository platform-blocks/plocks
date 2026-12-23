# Mentions

Type @ to select a person in a message. The value contains the displayed text and the stable ID and text offsets of each mention.

## Metadata

- Import: `import { Mentions } from '@plocks/ui';`
- Since: 0.4.0
- Docs: https://plocks.dev/components/Mentions
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/components/Mentions

## Props

- `value`: MentionsValue
- `defaultValue`: MentionsValue
- `onChange`: (value: MentionsValue) => void
- `suggestions` (required): Readonly<Record<string, readonly MentionOption[]>> — Suggestions indexed by trigger, e.g. { '@': people, '#': channels }.
- `suggestionsPosition`: 'above' | 'below'
- `limit`: number
- `w`: DimensionProp — Width
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`
- `styles`: StylesProp<Slot, Props> — Style overrides for the component's named parts. Applied after the component's own styles, and after `theme.components[name].styles`.

Plus the `TextArea` props (`id` `rows` `minRows` `maxRows` `autoResize` `maxLength` `showCharCounter` `bottomSection` `bottomSectionPointerEvents` `h` `flex` `focused` `resize` `textInputProps` `autoCapitalize` `autoCorrect` `autoFocus` `returnKeyType` `blurOnSubmit` `selectTextOnFocus` `textContentType` `textAlign` `spellCheck` `inputMode` `enterKeyHint` `selectionColor` `showSoftInputOnFocus` `editable` `scrollEnabled`): https://plocks.dev/llms/components/TextArea.md

Also accepts the shared props — field (`label` `description` `error` `success` `helperText` `required` `withAsterisk` `disabled` `readOnly` `size` `radius` `variant` `name` `accessibilityLabel` `accessibilityHint` `keyboardFocusId` `labelProps` `descriptionProps` `onFocus` `onBlur`), text field (`placeholder` `placeholderTextColor` `clearable` `clearButtonLabel` `onClear` `startSection` `endSection` `startSectionProps` `endSectionProps`), base (`style` `testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`), sizing (`fullWidth`), visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`), disclaimer (`disclaimer` `disclaimerProps`): https://plocks.dev/llms/guides/shared-props.md

## Types

```ts
export interface MentionsValue {
  text: string;
  mentions: MentionRange[];
}

export interface MentionOption {
  id: string;
  display: string;
}

export interface MentionRange extends MentionOption {
  trigger: string;
  /** UTF-16 offsets into text, including the trigger and excluding trailing whitespace. */
  start: number;
  end: number;
}
```

## Examples

### Basics

Type @ to select a person in a message. The value contains the displayed text and the stable ID and text offsets of each mention.

```tsx
import { Mentions } from '@plocks/ui';

export function Demo() {
  return (
    <Mentions
      label="Message"
      suggestions={{
        '@': [
          { id: '42', display: 'Alex Chen' },
          { id: '51', display: 'Alex Rivera' },
        ],
      }}
      placeholder="Mention a teammate"
    />
  );
}
```
