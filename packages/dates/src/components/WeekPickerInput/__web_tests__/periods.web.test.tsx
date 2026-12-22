import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { PlocksProvider } from '@plocks/ui';
import { WeekPickerInput } from '..';
import { QuarterPickerInput } from '../../QuarterPickerInput';

it('emits a Monday-based week crossing a year boundary and updates the field', async () => {
  const change = jest.fn();
  render(
    <PlocksProvider>
      <WeekPickerInput
        label="Week"
        weekPickerProps={{ defaultDate: new Date(2026, 0, 1), firstDayOfWeek: 1 }}
        onChange={change}
      />
    </PlocksProvider>,
  );
  const trigger = screen.getByRole('button', { name: 'Week' });
  fireEvent.click(trigger);
  fireEvent.click(await screen.findByRole('gridcell', { name: 'Thursday, January 1, 2026' }));
  expect(change).toHaveBeenLastCalledWith(new Date(2025, 11, 29));
  expect(trigger.textContent).toContain('Dec');
});
it('completes a reverse quarter range with normalized endpoints', async () => {
  const change = jest.fn();
  render(
    <PlocksProvider>
      <QuarterPickerInput type="range" label="Period" quarterPickerProps={{ year: 2026 }} onChange={change} />
    </PlocksProvider>,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Period' }));
  fireEvent.click(await screen.findByRole('gridcell', { name: 'Q4 2026' }));
  expect(change).toHaveBeenLastCalledWith([new Date(2026, 9, 1), null]);
  fireEvent.click(screen.getByRole('gridcell', { name: 'Q2 2026' }));
  expect(change).toHaveBeenLastCalledWith([new Date(2026, 3, 1), new Date(2026, 9, 1)]);
});
