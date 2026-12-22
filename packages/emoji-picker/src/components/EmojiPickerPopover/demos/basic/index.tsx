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
