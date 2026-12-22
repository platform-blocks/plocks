import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { PlocksProvider } from '@plocks/ui';
import { MaskedDateInput } from '..';
beforeEach(() => {
  jest.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
    x: 20, y: 20, top: 20, left: 20, right: 320, bottom: 60, width: 300, height: 40,
    toJSON: () => ({}),
  });
});
afterEach(() => jest.restoreAllMocks());

it('opens the calendar, selects a date, and resets the segments on an external value change', async () => {
  const change = jest.fn();
  const form = (value: Date) => <PlocksProvider><MaskedDateInput value={value} onChange={change} label="Due date" /></PlocksProvider>;
  const view = render(form(new Date(2026, 0, 10)));
  fireEvent.click(screen.getByRole('button', { name: 'Choose date' }));
  fireEvent.click(await screen.findByRole('gridcell', { name: 'Thursday, January 15, 2026' }));
  expect(change).toHaveBeenCalledWith(new Date(2026, 0, 15));
  view.rerender(form(new Date(2027, 1, 17)));
  expect((screen.getByRole('textbox', { name: 'Day' }) as HTMLInputElement).value).toBe('17');
  expect((screen.getByRole('textbox', { name: 'Year' }) as HTMLInputElement).value).toBe('2027');
});

it('orders by locale, accepts a whole pasted timestamp and rejects invalid leap dates', () => {
  const change = jest.fn();
  render(
    <PlocksProvider>
      <MaskedDateInput withTime label="Appointment" locale="en-GB" onChange={change} />
    </PlocksProvider>,
  );
  const fields = screen.getAllByRole('textbox');
  expect(fields.map((field) => field.getAttribute('aria-label'))).toEqual([
    'Day',
    'Month',
    'Year',
    'Hour',
    'Minute',
  ]);
  fireEvent.change(fields[0], { target: { value: '29/02/2024 14:05' } });
  expect(change).toHaveBeenLastCalledWith(new Date(2024, 1, 29, 14, 5));
  fireEvent.change(fields[2], { target: { value: '2025' } });
  expect(change).toHaveBeenLastCalledWith(null);
  expect(screen.getByText('Enter a valid date')).toBeTruthy();
});
