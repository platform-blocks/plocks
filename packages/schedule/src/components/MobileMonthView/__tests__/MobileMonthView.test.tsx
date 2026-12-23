import React from 'react';
import { Text } from 'react-native';
import { fireEvent, render, screen, within } from '@testing-library/react-native';

import type { ScheduleEvent } from '../../../core/types';
import { MobileMonthView } from '../MobileMonthView';

const d = (day: number, hours = 0, minutes = 0) => new Date(2026, 2, day, hours, minutes);
const EVENTS: ScheduleEvent[] = [
  { id: 1, title: 'Review', start: d(3, 14), end: d(3, 15) },
  { id: 2, title: 'Standup', start: d(3, 9), end: d(3, 9, 15), color: 'success' },
  { id: 3, title: 'Retro', start: d(3, 16), end: d(3, 17), color: 'success' },
  { id: 4, title: 'Trip', start: d(5), end: d(6), allDay: true, color: '#7c3aed' },
];

describe('MobileMonthView', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(d(12, 10));
  });
  afterEach(() => jest.useRealTimers());

  it('lists the selected day under the grid', () => {
    render(<MobileMonthView defaultDate={d(3)} events={EVENTS} locale="en-US" />);
    expect(screen.getByText('Tuesday, March 3')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Standup, Tuesday, March 3, 9:00 to 9:15 AM' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Review, Tuesday, March 3, 2:00 to 3:00 PM' })).toBeTruthy();
    expect(screen.queryByText('Trip')).toBeNull();
  });

  it('shows one dot per event color, up to maxDots', () => {
    render(<MobileMonthView defaultDate={d(3)} events={EVENTS} locale="en-US" />);
    const tuesday = screen.getByRole('button', { name: 'Tuesday, March 3, 2026, 3 events', selected: true });
    // Two colors among three events.
    expect(within(tuesday).getAllByTestId('schedule-day-dot')).toHaveLength(2);
    expect(within(screen.getByRole('button', { name: 'Friday, March 6, 2026, 1 event' })).getAllByTestId('schedule-day-dot')).toHaveLength(1);
    expect(within(screen.getByRole('button', { name: 'Wednesday, March 4, 2026' })).queryAllByTestId('schedule-day-dot')).toHaveLength(0);
  });

  it('selects a pressed day and shows its events', () => {
    const onSelectedDateChange = jest.fn();
    const onDayPress = jest.fn();
    const onEventPress = jest.fn();
    render(
      <MobileMonthView
        defaultDate={d(3)}
        events={EVENTS}
        locale="en-US"
        onSelectedDateChange={onSelectedDateChange}
        onDayPress={onDayPress}
        onEventPress={onEventPress}
      />
    );
    fireEvent.press(screen.getByRole('button', { name: 'Thursday, March 5, 2026, 1 event' }));
    expect(onSelectedDateChange).toHaveBeenCalledWith(d(5));
    expect(onDayPress).toHaveBeenCalledWith(d(5));
    expect(screen.getByText('Thursday, March 5')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Trip, Thursday, March 5 to Friday, March 6, All day' }));
    expect(onEventPress).toHaveBeenCalledWith(EVENTS[3]);
  });

  it('shows the empty state for a day without events', () => {
    render(<MobileMonthView defaultDate={d(3)} defaultSelectedDate={d(4)} events={EVENTS} locale="en-US" labels={{ noEvents: 'Nothing planned' }} />);
    expect(screen.getByText('Nothing planned')).toBeTruthy();
  });

  it('pages to the month of an outside day and keeps the controlled selection', () => {
    const onDateChange = jest.fn();
    const onSelectedDateChange = jest.fn();
    render(
      <MobileMonthView
        defaultDate={d(3)}
        selectedDate={d(3)}
        locale="en-US"
        onDateChange={onDateChange}
        onSelectedDateChange={onSelectedDateChange}
      />
    );
    fireEvent.press(screen.getByRole('button', { name: 'Thursday, April 2, 2026' }));
    expect(onDateChange).toHaveBeenCalledWith(new Date(2026, 3, 2));
    expect(onSelectedDateChange).toHaveBeenCalledWith(new Date(2026, 3, 2));
    expect(screen.getByText('April 2026')).toBeTruthy();
    // Controlled: the selection did not move.
    expect(screen.getByText('Tuesday, March 3')).toBeTruthy();
  });

  it('does not select days outside min / max and can hide the agenda', () => {
    const onSelectedDateChange = jest.fn();
    render(
      <MobileMonthView defaultDate={d(12)} locale="en-US" minDate={d(10)} withAgenda={false} onSelectedDateChange={onSelectedDateChange} />
    );
    fireEvent.press(screen.getByRole('button', { name: 'Monday, March 9, 2026', disabled: true }));
    expect(onSelectedDateChange).not.toHaveBeenCalled();
    expect(screen.queryByText('No events')).toBeNull();
  });

  it('supports renderDay and renderEvent', () => {
    render(
      <MobileMonthView
        defaultDate={d(3)}
        events={EVENTS}
        locale="en-US"
        renderDay={(date, context) => <Text>{`${date.getDate()}${context.selected ? '*' : ''}`}</Text>}
        renderEvent={(event, context) => <Text>{`${event.title} @ ${context.timeLabel}`}</Text>}
      />
    );
    expect(screen.getByText('3*')).toBeTruthy();
    expect(screen.getByText('Review @ 2:00 to 3:00 PM')).toBeTruthy();
  });
});
