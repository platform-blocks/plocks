import React from 'react';
import { render, fireEvent } from '@testing-library/react-native';
import { Button } from '@plocks/ui';
import { EmojiPickerPopover } from '..';
it('opens a native picker from a custom trigger and closes after selection', () => {
  const select = jest.fn();
  const view = render(
    <EmojiPickerPopover
      onSelect={select}
      testID="chooser"
      emojis={[{ id: 'heart', emoji: '❤️', name: 'Heart', category: 'reactions' }]}
    >
      <Button>React</Button>
    </EmojiPickerPopover>,
  );
  fireEvent.press(view.getByText('React'));
  fireEvent.press(view.getByTestId('chooser-emoji-heart'));
  expect(select).toHaveBeenCalledWith(expect.objectContaining({ id: 'heart' }));
  expect(view.queryByTestId('chooser-emoji-heart')).toBeNull();
});
