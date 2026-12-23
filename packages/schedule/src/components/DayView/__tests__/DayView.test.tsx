import React from 'react';
import { StyleSheet, Text } from 'react-native';
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';

import type { ScheduleEvent } from '../../../core/types';
import { DayView } from '../DayView';

const d = (day: number, hours = 0, minutes = 0) => new Date(2026, 2, day, hours, minutes);
const EVENTS: ScheduleEvent[] = [
  { id: 1, title: 'Review', start: d(3, 14), end: d(3, 15) },
  { id: 2, title: 'Design', start: d(3, 14, 30), end: d(3, 16), color: 'success' },
  { id: 3, title: 'Holiday', start: d(3), end: d(3), allDay: true },
  { id: 4, title: 'Tomorrow', start: d(4, 9), end: d(4, 10) },
];

const hidden = { includeHiddenElements: true };
const flat = (element: { props: { style?: unknown } }) => StyleSheet.flatten(element.props.style as never) as Record<string, unknown>;
/** The absolutely positioned box of an event. */
const boxOf = (id: number) => flat(screen.getByTestId(`schedule-event-${id}`));

describe('DayView', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(d(3, 10, 15));
  });
  afterEach(() => jest.useRealTimers());

  it('positions events on the time grid and puts overlapping ones side by side', () => {
    render(<DayView defaultDate={d(3)} events={EVENTS} locale="en-US" />);
    expect(screen.getByText('Tuesday, March 3, 2026')).toBeTruthy();
    // 24px per 30 minutes: 14:00 is 28 slots down, one hour is 48px tall.
    expect(boxOf(1)).toMatchObject({ top: 672, height: 48, start: '0%', width: '50%' });
    expect(boxOf(2)).toMatchObject({ top: 696, height: 72, start: '50%', width: '50%' });
    expect(screen.queryByText('Tomorrow')).toBeNull();
  });

  it('shows all-day events in the all-day row', () => {
    const { rerender } = render(<DayView defaultDate={d(3)} events={EVENTS} locale="en-US" />);
    expect(
      within(screen.getByTestId('schedule-all-day-row')).getByRole('button', { name: 'Holiday, Tuesday, March 3, All day' })
    ).toBeTruthy();
    expect(screen.queryByTestId('schedule-event-3')).toBeNull();
    rerender(<DayView defaultDate={d(3)} events={EVENTS} locale="en-US" withAllDayRow={false} />);
    expect(screen.queryByTestId('schedule-all-day-row')).toBeNull();
  });

  it('honours slotDuration, slotHeight, minTime and maxTime', () => {
    const onSlotPress = jest.fn();
    render(
      <DayView
        defaultDate={d(3)}
        events={EVENTS}
        locale="en-US"
        slotDuration={15}
        slotHeight={20}
        minTime="08:00"
        maxTime="18:00"
        onSlotPress={onSlotPress}
      />
    );
    // (14:00 - 08:00) / 15min * 20px
    expect(boxOf(1)).toMatchObject({ top: 480, height: 80 });
    expect(screen.getAllByRole('button', { name: /^Create event/ })).toHaveLength(40);
    expect(screen.queryByText('7 AM', hidden)).toBeNull();
    expect(screen.getByText('8 AM', hidden)).toBeTruthy();
    expect(screen.queryByText('6 PM', hidden)).toBeNull();
    fireEvent.press(screen.getByRole('button', { name: 'Create event, Tuesday, March 3, 2026, 9:15 AM' }));
    expect(onSlotPress).toHaveBeenCalledWith({ start: d(3, 9, 15), end: d(3, 9, 30), date: d(3) });
  });

  it('labels slots at slotLabelInterval', () => {
    render(<DayView defaultDate={d(3)} locale="en-US" minTime={540} maxTime={720} slotLabelInterval={30} />);
    expect(screen.getByText('9:30 AM', hidden)).toBeTruthy();
    expect(screen.getByText('11:30 AM', hidden)).toBeTruthy();
    expect(screen.queryByText('12 PM', hidden)).toBeNull();
  });

  it('shades the time outside business hours at exact minutes', () => {
    render(<DayView defaultDate={d(3)} locale="en-US" businessHours={{ start: '08:20', end: 17 * 60 + 10 }} />);
    const shaded = screen.getAllByTestId('schedule-closed-hours').map((node) => flat(node));
    expect(shaded).toHaveLength(2);
    // 08:20 = 500 minutes = 400px; 17:10 = 1030 minutes = 824px; the day is 1152px tall.
    expect(shaded[0]).toMatchObject({ top: 0, height: 400 });
    expect(shaded[1]).toMatchObject({ top: 824, height: 328 });
  });

  it('draws the current-time line on today and moves it', () => {
    render(<DayView defaultDate={d(3)} locale="en-US" />);
    const line = () => screen.getByTestId('schedule-now-indicator');
    expect(flat(line()).top).toBe(492);
    expect(screen.getByLabelText('Current time, 10:15 AM')).toBeTruthy();
    act(() => {
      jest.advanceTimersByTime(15 * 60 * 1000);
    });
    expect(flat(line()).top).toBe(504);
  });

  it('has no current-time line on other days or when turned off', () => {
    const { unmount } = render(<DayView defaultDate={d(4)} locale="en-US" />);
    expect(screen.queryByTestId('schedule-now-indicator')).toBeNull();
    unmount();
    render(<DayView defaultDate={d(3)} locale="en-US" withCurrentTimeIndicator={false} />);
    expect(screen.queryByTestId('schedule-now-indicator')).toBeNull();
  });

  it('opens scrolled to the current time, or to initialScrollTime', () => {
    const { unmount } = render(<DayView defaultDate={d(3)} locale="en-US" />);
    // An hour above 10:15.
    expect(screen.getByTestId('schedule-time-scroll').props.contentOffset).toEqual({ x: 0, y: 444 });
    unmount();
    render(<DayView defaultDate={d(4)} locale="en-US" initialScrollTime="07:00" />);
    expect(screen.getByTestId('schedule-time-scroll').props.contentOffset).toEqual({ x: 0, y: 336 });
  });

  it('pages by day, skipping hidden weekend days', () => {
    const onDateChange = jest.fn();
    render(<DayView defaultDate={d(6)} locale="en-US" withWeekendDays={false} onDateChange={onDateChange} />);
    fireEvent.press(screen.getByRole('button', { name: 'Next' }));
    expect(onDateChange).toHaveBeenCalledWith(d(9));
    expect(screen.getByText('Monday, March 9, 2026')).toBeTruthy();
  });

  it('reports event presses and supports renderEvent', () => {
    const onEventPress = jest.fn();
    render(
      <DayView
        defaultDate={d(3)}
        events={EVENTS}
        locale="en-US"
        onEventPress={onEventPress}
        renderEvent={(event, context) => <Text>{`${event.title}/${context.view}`}</Text>}
      />
    );
    expect(screen.getByText('Review/day')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Design, Tuesday, March 3, 2:30 to 4:00 PM' }));
    expect(onEventPress).toHaveBeenCalledWith(EVENTS[1]);
  });
});
