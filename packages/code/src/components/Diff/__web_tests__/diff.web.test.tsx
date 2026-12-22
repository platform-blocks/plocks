import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { PlocksProvider } from '@plocks/ui';
import { Diff } from '..';
import { compareLines } from '../model';
it('aligns replacements including blank lines and preserves the final newline change', () => {
  const rows = compareLines('a\n\nb\n', 'a\nb');
  expect(rows.map((row) => [row.left?.text, row.right?.text, row.changed])).toEqual([
    ['a\n', 'a\n', false],
    ['\n', 'b', true],
    ['b\n', undefined, true],
  ]);
});
it('exposes collapsed context and split word changes', () => {
  render(
    <PlocksProvider>
      <Diff
        previousValue={'same\nold name\n'}
        currentValue={'same\nnew name\n'}
        mode="split"
        granularity="word"
        contextLines={0}
      />
    </PlocksProvider>,
  );
  expect(screen.getByText('old')).toBeTruthy();
  expect(screen.getByText('new')).toBeTruthy();
  fireEvent.click(screen.getByRole('button', { name: 'Show 1 unchanged line' }));
  expect(screen.getAllByText(/same/)).toHaveLength(2);
});
