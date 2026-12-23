import React from 'react';
import { act, fireEvent, render as rtlRender, screen, within } from '@testing-library/react';
import { PlocksProvider } from '@plocks/ui';

import { MobileMonthView } from '../MobileMonthView';

const render = (ui: React.ReactElement) => rtlRender(<PlocksProvider>{ui}</PlocksProvider>);
const focused = () => document.activeElement as HTMLElement;
const press = (key: string) =>
  act(() => {
    fireEvent.keyDown(focused(), { key });
  });
const cell = (name: string) => screen.getByRole('gridcell', { name });

const d = (day: number, hours = 0, minutes = 0) => new Date(2026, 2, day, hours, minutes);
const EVENTS = [
  { id: 1, title: 'Review', start: d(3, 14), end: d(3, 15) },
  { id: 2, title: 'Standup', start: d(4, 9), end: d(4, 9, 15), color: 'success' },
];

describe('MobileMonthView (react-native-web DOM)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(d(12, 10));
  });
  afterEach(() => jest.useRealTimers());

  it('renders a grid whose selected day is the tab stop', () => {
    render(<MobileMonthView defaultDate={d(3)} events={EVENTS} locale="en-US" />);
    const grid = screen.getByRole('grid', { name: 'March 2026' });
    // Six week rows by default, so the list below does not jump while paging.
    expect(within(grid).getAllByRole('row')).toHaveLength(7);
    const selected = cell('Tuesday, March 3, 2026, 1 event');
    expect(selected.getAttribute('aria-selected')).toBe('true');
    expect(selected.tabIndex).toBe(0);
    expect(cell('Thursday, March 12, 2026').getAttribute('aria-current')).toBe('date');
    expect(within(selected).getAllByTestId('schedule-day-dot')).toHaveLength(1);
  });

  it('selects with the keyboard and lists that day', () => {
    const onSelectedDateChange = jest.fn();
    render(<MobileMonthView defaultDate={d(3)} events={EVENTS} locale="en-US" onSelectedDateChange={onSelectedDateChange} />);
    expect(screen.getByRole('button', { name: 'Review, Tuesday, March 3, 2:00 to 3:00 PM' })).toBeTruthy();
    act(() => cell('Tuesday, March 3, 2026, 1 event').focus());
    press('ArrowRight');
    // Moving focus does not select.
    expect(onSelectedDateChange).not.toHaveBeenCalled();
    press(' ');
    expect(onSelectedDateChange).toHaveBeenCalledWith(d(4));
    expect(cell('Wednesday, March 4, 2026, 1 event').getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('button', { name: 'Standup, Wednesday, March 4, 9:00 to 9:15 AM' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Review, Tuesday, March 3, 2:00 to 3:00 PM' })).toBeNull();
  });

  it('selects on click and shows the empty state', () => {
    render(<MobileMonthView defaultDate={d(3)} events={EVENTS} locale="en-US" />);
    act(() => {
      fireEvent.click(cell('Friday, March 6, 2026'));
    });
    expect(screen.getByText('Friday, March 6')).toBeTruthy();
    expect(screen.getByText('No events')).toBeTruthy();
  });
});
