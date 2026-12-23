import React from 'react';
import { act, fireEvent, render as rtlRender, screen } from '@testing-library/react';
import { PlocksProvider } from '@plocks/ui';

import { AgendaView } from '../AgendaView';

const render = (ui: React.ReactElement) => rtlRender(<PlocksProvider>{ui}</PlocksProvider>);

const d = (day: number, hours = 0, minutes = 0) => new Date(2026, 2, day, hours, minutes);
const EVENTS = [
  { id: 1, title: 'Review', start: d(3, 14), end: d(3, 15) },
  { id: 2, title: 'Offsite', start: d(4), end: d(5), allDay: true },
];

describe('AgendaView (react-native-web DOM)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(d(3, 10));
  });
  afterEach(() => jest.useRealTimers());

  it('renders day headings and focusable, fully named events', () => {
    const onEventPress = jest.fn();
    render(<AgendaView defaultDate={d(3)} events={EVENTS} locale="en-US" numberOfDays={7} onEventPress={onEventPress} />);
    expect(screen.getAllByRole('heading', { level: 3 }).map((node) => node.textContent)).toEqual([
      'Tuesday, March 3',
      'Wednesday, March 4',
      'Thursday, March 5',
    ]);
    const review = screen.getByRole('button', { name: 'Review, Tuesday, March 3, 2:00 to 3:00 PM' });
    expect(review.tabIndex).toBe(0);
    act(() => {
      fireEvent.click(review);
    });
    expect(onEventPress).toHaveBeenCalledWith(EVENTS[0]);
    expect(screen.getAllByRole('button', { name: 'Offsite, Wednesday, March 4 to Thursday, March 5, All day' })).toHaveLength(2);
  });

  it('shows the empty state and pages', () => {
    render(<AgendaView defaultDate={d(10)} events={EVENTS} locale="en-US" numberOfDays={7} />);
    expect(screen.getByText('No events')).toBeTruthy();
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Previous' }));
    });
    expect(screen.getByText('Mar 3 – Mar 9, 2026')).toBeTruthy();
    expect(screen.queryByText('No events')).toBeNull();
  });
});
