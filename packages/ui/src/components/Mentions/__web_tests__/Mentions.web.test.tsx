import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { Mentions } from '..';
import { editMentions } from '../edit';
import { PlocksProvider } from '../../../core/theme/PlocksProvider';

it('keyboard-selects the second of two identical names and preserves surrounding text', () => {
  const change = jest.fn();
  render(
    <PlocksProvider>
      <Mentions
        label="Reply"
        defaultValue={{ text: 'Hi !', mentions: [] }}
        onChange={change}
        suggestions={{
          '@': [
            { id: 'a', display: 'Alex' },
            { id: 'b', display: 'Alex' },
          ],
        }}
      />
    </PlocksProvider>,
  );
  const input = screen.getByRole('textbox');
  fireEvent.focus(input);
  fireEvent.change(input, { target: { value: 'Hi @Al!' } });
  expect(screen.getAllByRole('option')).toHaveLength(2);
  fireEvent.keyDown(input, { key: 'ArrowDown' });
  fireEvent.keyDown(input, { key: 'Enter' });
  expect(change).toHaveBeenLastCalledWith({
    text: 'Hi @Alex!',
    mentions: [{ id: 'b', display: 'Alex', trigger: '@', start: 3, end: 8 }],
  });
  expect(screen.queryByRole('listbox')).toBeNull();
});

it('retains the identity of the untouched duplicate when deleting a selection', () => {
  const first = { id: 'a', display: 'Alex', trigger: '@', start: 0, end: 5 };
  const second = { ...first, id: 'b', start: 6, end: 11 };
  const draft = { text: '@Alex @Alex', mentions: [first, second] };
  expect(editMentions(draft, '@Alex', { start: 0, end: 6 }).value.mentions).toEqual([{ ...first, id: 'b' }]);
  expect(editMentions(draft, '@Aex @Alex', { start: 2, end: 3 }).value.mentions).toEqual([
    { ...second, start: 5, end: 10 },
  ]);
});
