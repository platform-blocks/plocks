import React from 'react';
import { StyleSheet } from 'react-native';
import { fireEvent, render, screen, within } from '@testing-library/react-native';

import * as timeGrid from '../../../core/timeGrid';
import type { ScheduleEvent } from '../../../core/types';
import { WeekView } from '../WeekView';

const d = (day: number, hours = 0, minutes = 0) => new Date(2026, 2, day, hours, minutes);
const EVENTS: ScheduleEvent[] = [
  { id: 1, title: 'Review', start: d(3, 14), end: d(3, 15) },
  { id: 2, title: 'Night shift', start: d(4, 22), end: d(5, 2) },
  { id: 3, title: 'Trip', start: d(5), end: d(9), allDay: true },
  { id: 4, title: 'Weekend', start: d(7, 10), end: d(7, 11) },
];

const flat = (element: { props: { style?: unknown } }) => StyleSheet.flatten(element.props.style as never) as Record<string, unknown>;
const column = (key: string) => screen.getByTestId(`schedule-day-column-${key}`);

describe('WeekView', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(d(3, 10, 15));
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('renders seven day columns, or five without weekend days', () => {
    const { unmount } = render(<WeekView defaultDate={d(3)} events={EVENTS} locale="en-US" />);
    expect(screen.getByText('Mar 1 – Mar 7, 2026')).toBeTruthy();
    expect(screen.getAllByTestId(/^schedule-day-column-/)).toHaveLength(7);
    expect(within(column('2026-03-07')).getByText('Weekend')).toBeTruthy();
    unmount();

    render(<WeekView defaultDate={d(3)} events={EVENTS} locale="en-US" withWeekendDays={false} />);
    expect(screen.getAllByTestId(/^schedule-day-column-/)).toHaveLength(5);
    expect(screen.getByText('Mar 2 – Mar 6, 2026')).toBeTruthy();
    expect(screen.queryByText('Weekend')).toBeNull();
  });

  it('starts the week on firstDayOfWeek, or on the locale default', () => {
    const { unmount } = render(<WeekView defaultDate={d(3)} locale="en-US" firstDayOfWeek={1} />);
    expect(screen.getByText('Mar 2 – Mar 8, 2026')).toBeTruthy();
    unmount();
    render(<WeekView defaultDate={d(3)} locale="en-GB" />);
    expect(screen.getByText('2 Mar – 8 Mar 2026')).toBeTruthy();
  });

  it('places events in their day and splits overnight events at midnight', () => {
    render(<WeekView defaultDate={d(3)} events={EVENTS} locale="en-US" />);
    expect(within(column('2026-03-03')).getByText('Review')).toBeTruthy();
    const name = 'Night shift, Wednesday, March 4 10:00 PM to Thursday, March 5 2:00 AM';
    expect(within(column('2026-03-04')).getByRole('button', { name })).toBeTruthy();
    expect(within(column('2026-03-05')).getByRole('button', { name })).toBeTruthy();
    expect(flat(within(column('2026-03-04')).getByTestId('schedule-event-2'))).toMatchObject({ top: 1056, height: 96 });
    expect(flat(within(column('2026-03-05')).getByTestId('schedule-event-2'))).toMatchObject({ top: 0, height: 96 });
  });

  it('spans all-day events across the all-day row', () => {
    render(<WeekView defaultDate={d(3)} events={EVENTS} locale="en-US" />);
    const row = within(screen.getByTestId('schedule-all-day-row'));
    expect(row.getByRole('button', { name: 'Trip, Thursday, March 5 to Monday, March 9, All day' })).toBeTruthy();
    // Thursday is the fifth of seven columns; the event runs to the end of the week.
    const box = flat(row.getByTestId('schedule-all-day-event-3'));
    expect(parseFloat(box.start as string)).toBeCloseTo((4 / 7) * 100);
    expect(parseFloat(box.width as string)).toBeCloseTo((3 / 7) * 100);
  });

  it('scrolls the days sideways beside a fixed gutter', () => {
    render(<WeekView defaultDate={d(3)} events={EVENTS} locale="en-US" dayColumnMinWidth={120} />);
    const scroller = screen.getByTestId('schedule-day-scroll');
    expect(scroller.props.horizontal).toBe(true);
    expect(StyleSheet.flatten(scroller.props.contentContainerStyle)).toMatchObject({ minWidth: 840, flexGrow: 1 });
    // The time labels live outside the horizontal scroller.
    expect(within(scroller).queryByText('9 AM', { includeHiddenElements: true })).toBeNull();
    expect(screen.getByText('9 AM', { includeHiddenElements: true })).toBeTruthy();
  });

  it('highlights today and can turn that off', () => {
    const { unmount } = render(<WeekView defaultDate={d(3)} locale="en-US" />);
    expect(screen.getByLabelText('Tuesday, March 3, 2026').props['aria-selected']).toBe(true);
    expect(within(column('2026-03-03')).getByTestId('schedule-now-indicator')).toBeTruthy();
    unmount();
    render(<WeekView defaultDate={d(3)} locale="en-US" highlightToday={false} />);
    expect(screen.getByLabelText('Tuesday, March 3, 2026').props['aria-selected']).toBeUndefined();
  });

  it('reports slot, day-header and event presses', () => {
    const onSlotPress = jest.fn();
    const onDayPress = jest.fn();
    const onEventPress = jest.fn();
    render(
      <WeekView
        defaultDate={d(3)}
        events={EVENTS}
        locale="en-US"
        slotDuration={60}
        onSlotPress={onSlotPress}
        onDayPress={onDayPress}
        onEventPress={onEventPress}
      />
    );
    fireEvent.press(screen.getByRole('button', { name: 'Create event, Friday, March 6, 2026, 3:00 PM' }));
    expect(onSlotPress).toHaveBeenCalledWith({ start: d(6, 15), end: d(6, 16), date: d(6) });
    fireEvent.press(screen.getByRole('button', { name: 'Friday, March 6, 2026' }));
    expect(onDayPress).toHaveBeenCalledWith(d(6));
    fireEvent.press(screen.getByRole('button', { name: 'Review, Tuesday, March 3, 2:00 to 3:00 PM' }));
    expect(onEventPress).toHaveBeenCalledWith(EVENTS[0]);
  });

  it('pages by week', () => {
    const onDateChange = jest.fn();
    render(<WeekView defaultDate={d(3)} locale="en-US" onDateChange={onDateChange} />);
    fireEvent.press(screen.getByRole('button', { name: 'Previous' }));
    expect(onDateChange).toHaveBeenCalledWith(new Date(2026, 1, 24));
    expect(screen.getByText('Feb 22 – Feb 28, 2026')).toBeTruthy();
  });

  it('does not recompute the layout of 100 events on unrelated re-renders or clock ticks', () => {
    const many: ScheduleEvent[] = Array.from({ length: 100 }, (_, index) => ({
      id: index,
      title: `Event ${index}`,
      start: d(1 + (index % 7), 8 + (index % 9), (index * 10) % 60),
      end: d(1 + (index % 7), 9 + (index % 9), (index * 10) % 60),
    }));
    const layoutTimeGrid = jest.spyOn(timeGrid, 'layoutTimeGrid');
    const { rerender } = render(<WeekView date={d(3)} events={many} locale="en-US" />);
    expect(layoutTimeGrid).toHaveBeenCalledTimes(1);
    expect(screen.getAllByRole('button', { name: /^Event \d+,/ })).toHaveLength(100);

    rerender(<WeekView date={new Date(d(3))} events={many} locale="en-US" onEventPress={() => {}} testID="week" />);
    // Another day of the same week shows the same days.
    rerender(<WeekView date={d(5)} events={many} locale="en-US" />);
    jest.advanceTimersByTime(5 * 60 * 1000);
    expect(layoutTimeGrid).toHaveBeenCalledTimes(1);

    rerender(<WeekView date={d(12)} events={many} locale="en-US" />);
    expect(layoutTimeGrid).toHaveBeenCalledTimes(2);
  });
});
