# EmojiPickerPopover

Open an emoji picker from a custom pressable. Desktop uses an anchored popover and small screens use a sheet.

## Metadata

- Import: `import { EmojiPickerPopover } from '@plocks/emoji-picker';`
- Install: `npm install @plocks/emoji-picker` — a separate package from `@plocks/ui`
- Since: 0.4.0
- Docs: https://plocks.dev/components/EmojiPickerPopover
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/emoji-picker/src/components/EmojiPickerPopover

## Props

- `children` (required): React.ReactElement — A pressable that forwards onPress and accessibility props.
- `opened`: boolean
- `defaultOpened`: boolean
- `onOpenChange`: (opened: boolean) => void
- `closeOnSelect`: boolean
- `title`: string
- `position`: PopoverProps['position']
- `w`: DimensionProp — Width
- `h`: DimensionProp — Height
- `miw`: DimensionProp — Minimum width
- `maw`: DimensionProp — Maximum width
- `mih`: DimensionProp — Minimum height
- `mah`: DimensionProp — Maximum height
- `bg`: ThemeColor — Background: a `theme.backgrounds` token (`'surface'`, `'subtle'`, `'elevated'`…), a palette name (its subtle tint), `'primary.5'` shade syntax, or any CSS color.
- `opacity`: number — Opacity, `0`–`1`

Plus the `EmojiPicker` props (`onSelect` `emojis` `categoryLabels` `skinTone` `defaultSkinTone` `onSkinToneChange` `recent` `defaultRecent` `onRecentChange` `maxRecent` `searchPlaceholder` `emptyText` `withBorder`): https://plocks.dev/llms/components/EmojiPicker.md

Also accepts the shared props — base (`style` `testID`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`), sizing (`fullWidth`), visibility (`lightHidden` `darkHidden` `hiddenFrom` `visibleFrom`): https://plocks.dev/llms/guides/shared-props.md

## Examples

### Basics

Open an emoji picker from a custom pressable. Desktop uses an anchored popover and small screens use a sheet.

```tsx
import { useState } from 'react';
import { Button } from '@plocks/ui';
import { EmojiPickerPopover } from '@plocks/emoji-picker';

export function Demo() {
  const [emoji, setEmoji] = useState('☺');
  return (
    <EmojiPickerPopover onSelect={(choice) => setEmoji(choice.emoji)}>
      <Button accessibilityLabel="Choose reaction">{emoji}</Button>
    </EmojiPickerPopover>
  );
}
```
