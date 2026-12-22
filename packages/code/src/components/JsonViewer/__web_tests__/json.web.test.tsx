import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { PlocksProvider } from '@plocks/ui';
import { JsonViewer } from '..';
it('renders distinct escaped keys, nested values and copies only the selected subtree', async () => {
  const writeText = jest.fn(async () => {});
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
  render(
    <PlocksProvider>
      <JsonViewer expandAll value={{ 'a/b': null, a: { b: [true, 'hello'] } }} />
    </PlocksProvider>,
  );
  expect(screen.getByText('a/b: null')).toBeTruthy();
  expect(screen.getByText('0: true')).toBeTruthy();
  expect(screen.getByText('1: "hello"')).toBeTruthy();
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Copy b: Array (2)' })); });
  expect(writeText).toHaveBeenCalledWith(JSON.stringify([true, 'hello'], null, 2));
});
