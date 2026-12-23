import React from 'react';
import * as ReactNative from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';

import type { ScheduleEvent } from '../../../core/types';
import { Schedule } from '../Schedule';

const d = (day: number, hours = 0, minutes = 0) => new Date(2026, 2, day, hours, minutes);
const EVENTS: ScheduleEvent[] = [
  { id: 1, title: 'Review', start: d(3, 14), end: d(3, 15) },
  { id: 2, title: 'Trip', start: d(5), end: d(6), allDay: true },
];
const REVIEW = 'Review, Tuesday, March 3, 2:00 to 3:00 PM';

const dimensions = jest.spyOn(ReactNative.Dimensions, 'get');
const setWidth = (width: number) => dimensions.mockReturnValue({ width, height: 800, scale: 2, fontScale: 1 });
const tab = (name: string) => screen.getByRole('radio', { name });

describe('Schedule', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(d(3, 10, 15));
    setWidth(1280);
  });
  afterEach(() => jest.useRealTimers());
  afterAll(() => dimensions.mockRestore());

  it('shows the month grid on wide viewports', () => {
    render(<Schedule defaultDate={d(3)} events={EVENTS} locale="en-US" />);
    expect(screen.getByText('March 2026')).toBeTruthy();
    expect(screen.getByRole('button', { name: REVIEW })).toBeTruthy();
    // The month grid, not the phone layout: no day list under it.
    expect(screen.queryByText('Tuesday, March 3')).toBeNull();
    expect(screen.getAllByText('Trip')).toHaveLength(1);
  });

  it('shows the phone month layout on narrow viewports, or when compact', () => {
    setWidth(390);
    const { unmount } = render(<Schedule defaultDate={d(3)} events={EVENTS} locale="en-US" />);
    expect(screen.getByText('Tuesday, March 3')).toBeTruthy();
    expect(screen.getAllByTestId('schedule-day-dot').length).toBeGreaterThan(0);
    unmount();

    setWidth(1280);
    render(<Schedule defaultDate={d(3)} events={EVENTS} locale="en-US" compact />);
    expect(screen.getByText('Tuesday, March 3')).toBeTruthy();
  });

  it('switches views and keeps the date', () => {
    const onViewChange = jest.fn();
    render(<Schedule defaultDate={d(3)} events={EVENTS} locale="en-US" onViewChange={onViewChange} />);
    fireEvent.press(tab('Week'));
    expect(onViewChange).toHaveBeenLastCalledWith('week');
    expect(screen.getByText('Mar 1 – Mar 7, 2026')).toBeTruthy();
    expect(screen.getAllByTestId(/^schedule-day-column-/)).toHaveLength(7);

    fireEvent.press(tab('Day'));
    expect(screen.getByText('Tuesday, March 3, 2026')).toBeTruthy();
    expect(screen.getAllByTestId(/^schedule-day-column-/)).toHaveLength(1);

    fireEvent.press(tab('Agenda'));
    expect(screen.getByText('Mar 3 – Apr 1, 2026')).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Thursday, March 5' })).toBeTruthy();
  });

  it('navigates by the period of the current view', () => {
    const onDateChange = jest.fn();
    render(<Schedule defaultDate={d(3)} defaultView="week" locale="en-US" onDateChange={onDateChange} />);
    fireEvent.press(screen.getByRole('button', { name: 'Next' }));
    expect(onDateChange).toHaveBeenLastCalledWith(d(10));
    fireEvent.press(tab('Month'));
    fireEvent.press(screen.getByRole('button', { name: 'Next' }));
    expect(onDateChange).toHaveBeenLastCalledWith(new Date(2026, 3, 10));
    expect(screen.getByText('April 2026')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Today' }));
    expect(screen.getByText('March 2026')).toBeTruthy();
  });

  it('is controllable', () => {
    const onViewChange = jest.fn();
    const onDateChange = jest.fn();
    render(
      <Schedule view="day" date={d(3)} events={EVENTS} locale="en-US" onViewChange={onViewChange} onDateChange={onDateChange} />
    );
    fireEvent.press(tab('Month'));
    fireEvent.press(screen.getByRole('button', { name: 'Next' }));
    expect(onViewChange).toHaveBeenCalledWith('month');
    expect(onDateChange).toHaveBeenCalledWith(d(4));
    expect(screen.getByText('Tuesday, March 3, 2026')).toBeTruthy();
  });

  it('limits the switcher to `views` and hides it for a single view', () => {
    const { unmount } = render(<Schedule defaultDate={d(3)} locale="en-US" views={['week', 'agenda']} />);
    expect(screen.getAllByRole('radio')).toHaveLength(2);
    // Without a month view the first listed view is the default.
    expect(screen.getByText('Mar 1 – Mar 7, 2026')).toBeTruthy();
    unmount();
    render(<Schedule defaultDate={d(3)} locale="en-US" views={['month']} />);
    expect(screen.queryAllByRole('radio')).toHaveLength(0);
  });

  it('opens the day when a week day header is pressed', () => {
    const onDayPress = jest.fn();
    render(<Schedule defaultDate={d(3)} defaultView="week" locale="en-US" onDayPress={onDayPress} />);
    fireEvent.press(screen.getByRole('button', { name: 'Friday, March 6, 2026' }));
    expect(onDayPress).toHaveBeenCalledWith(d(6));
    expect(screen.getByText('Friday, March 6, 2026')).toBeTruthy();
    expect(screen.getAllByTestId(/^schedule-day-column-/)).toHaveLength(1);
  });

  it('passes shared and per-view props down', () => {
    const onEventPress = jest.fn();
    const onSlotPress = jest.fn();
    render(
      <Schedule
        defaultDate={d(3)}
        defaultView="day"
        events={EVENTS}
        locale="en-US"
        labels={{ today: 'Now', week: 'Wk' }}
        minTime="08:00"
        maxTime="18:00"
        slotDuration={60}
        onSlotPress={onSlotPress}
        onEventPress={onEventPress}
        monthViewProps={{ maxEventsPerDay: 0 }}
      />
    );
    expect(screen.getByRole('button', { name: 'Now' })).toBeTruthy();
    expect(tab('Wk')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /^Create event/ })).toHaveLength(10);
    fireEvent.press(screen.getByRole('button', { name: 'Create event, Tuesday, March 3, 2026, 9:00 AM' }));
    expect(onSlotPress).toHaveBeenCalledWith({ start: d(3, 9), end: d(3, 10), date: d(3) });
    fireEvent.press(screen.getByRole('button', { name: REVIEW }));
    expect(onEventPress).toHaveBeenCalledWith(EVENTS[0]);

    fireEvent.press(tab('Month'));
    expect(screen.queryByRole('button', { name: REVIEW })).toBeNull();
    expect(screen.getByRole('button', { name: 'Show 1 more event on Tuesday, March 3, 2026' })).toBeTruthy();
  });

  it('disables navigation past min / max and can hide the header', () => {
    const { unmount } = render(
      <Schedule defaultDate={d(3)} locale="en-US" minDate={d(1)} maxDate={new Date(2026, 3, 15)} />
    );
    expect(screen.getByRole('button', { name: 'Previous', disabled: true })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Next', disabled: false })).toBeTruthy();
    unmount();
    render(<Schedule defaultDate={d(3)} locale="en-US" withHeader={false} />);
    expect(screen.queryByRole('button', { name: 'Today' })).toBeNull();
  });
});
