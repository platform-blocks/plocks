import React from 'react';
import { Text } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';

import * as rowLayout from '../../../core/rowLayout';
import type { ScheduleEvent } from '../../../core/types';
import { MonthView } from '../MonthView';

const d = (day: number, hours = 0, minutes = 0) => new Date(2026, 2, day, hours, minutes);
const event = (id: string, start: Date, end: Date, extra: Partial<ScheduleEvent> = {}): ScheduleEvent => ({
  id,
  title: id,
  start,
  end,
  ...extra,
});

const EVENTS: ScheduleEvent[] = [
  event('Review', d(3, 14), d(3, 15)),
  event('Trip', d(5), d(10), { allDay: true, color: 'success' }),
];

describe('MonthView', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(d(12, 10));
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('renders the month with fully labelled events and days', () => {
    render(<MonthView defaultDate={d(3)} events={EVENTS} locale="en-US" />);
    expect(screen.getByText('March 2026')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Review, Tuesday, March 3, 2:00 to 3:00 PM' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Tuesday, March 3, 2026, 1 event' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Wednesday, March 4, 2026' })).toBeTruthy();
  });

  it('splits a multi-day event into one bar per week', () => {
    render(<MonthView defaultDate={d(3)} events={EVENTS} locale="en-US" />);
    expect(
      screen.getAllByRole('button', { name: 'Trip, Thursday, March 5 to Tuesday, March 10, All day' })
    ).toHaveLength(2);
  });

  it('reports event and day presses', () => {
    const onEventPress = jest.fn();
    const onDayPress = jest.fn();
    render(
      <MonthView defaultDate={d(3)} events={EVENTS} locale="en-US" onEventPress={onEventPress} onDayPress={onDayPress} />
    );
    fireEvent.press(screen.getByRole('button', { name: 'Review, Tuesday, March 3, 2:00 to 3:00 PM' }));
    expect(onEventPress).toHaveBeenCalledWith(EVENTS[0]);
    fireEvent.press(screen.getByRole('button', { name: 'Wednesday, March 4, 2026' }));
    expect(onDayPress).toHaveBeenCalledWith(d(4));
  });

  it('pages with the header and reports the new date', () => {
    const onDateChange = jest.fn();
    render(<MonthView defaultDate={d(31)} locale="en-US" onDateChange={onDateChange} />);
    fireEvent.press(screen.getByRole('button', { name: 'Previous' }));
    expect(onDateChange).toHaveBeenLastCalledWith(new Date(2026, 1, 28));
    expect(screen.getByText('February 2026')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Today' }));
    expect(screen.getByText('March 2026')).toBeTruthy();
  });

  it('stays on the controlled date', () => {
    const onDateChange = jest.fn();
    render(<MonthView date="2026-03-15T12:00:00" locale="en-US" onDateChange={onDateChange} />);
    fireEvent.press(screen.getByRole('button', { name: 'Next' }));
    expect(onDateChange).toHaveBeenCalledTimes(1);
    expect(screen.getByText('March 2026')).toBeTruthy();
  });

  it('collapses extra events into "+N more" and lists them', () => {
    const busy = ['a', 'b', 'c', 'd', 'e'].map((id, index) => event(id, d(3, 9 + index), d(3, 10 + index)));
    render(<MonthView defaultDate={d(3)} events={busy} locale="en-US" maxEventsPerDay={2} />);
    expect(screen.queryByRole('button', { name: /^c, / })).toBeNull();
    fireEvent.press(screen.getByRole('button', { name: 'Show 3 more events on Tuesday, March 3, 2026' }));
    expect(screen.getByText('Events on Tuesday, March 3, 2026')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'e, Tuesday, March 3, 1:00 to 2:00 PM' })).toBeTruthy();
  });

  it('hands "+N more" to onMorePress when given', () => {
    const busy = ['a', 'b', 'c'].map((id, index) => event(id, d(3, 9 + index), d(3, 10 + index)));
    const onMorePress = jest.fn();
    render(<MonthView defaultDate={d(3)} events={busy} locale="en-US" maxEventsPerDay={1} onMorePress={onMorePress} />);
    fireEvent.press(screen.getByText('+2 more'));
    expect(onMorePress).toHaveBeenCalledWith(d(3), busy);
    expect(screen.queryByText('Events on Tuesday, March 3, 2026')).toBeNull();
  });

  it('hides weekend days and honours firstDayOfWeek', () => {
    render(<MonthView defaultDate={d(3)} locale="en-US" withWeekendDays={false} firstDayOfWeek={1} />);
    expect(screen.queryByText('Sat')).toBeNull();
    expect(screen.queryByText('Sun')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Saturday, March 7, 2026' })).toBeNull();
    expect(screen.getByRole('button', { name: 'Monday, March 2, 2026' })).toBeTruthy();
  });

  it('marks today and disables days outside min / max', () => {
    render(<MonthView defaultDate={d(3)} locale="en-US" minDate={d(10)} maxDate={d(20)} />);
    expect(screen.getByRole('button', { name: 'Thursday, March 12, 2026', selected: true })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Monday, March 9, 2026', disabled: true })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Saturday, March 21, 2026', disabled: true })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Previous', disabled: true })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Next', disabled: true })).toBeTruthy();
  });

  it('supports renderDay, getDayProps, renderEvent and labels', () => {
    render(
      <MonthView
        defaultDate={d(3)}
        events={EVENTS}
        locale="en-US"
        labels={{ today: 'Heute', allDay: 'Ganztägig' }}
        renderDay={(date, context) => <Text>{`${date.getDate()}:${context.events.length}`}</Text>}
        getDayProps={(date) => ({ testID: `day-${date.getMonth() + 1}-${date.getDate()}` })}
        renderEvent={(item, context) => <Text>{`${item.title}|${context.timeLabel}`}</Text>}
      />
    );
    expect(screen.getByText('3:1')).toBeTruthy();
    expect(screen.getAllByTestId('day-3-3')).toHaveLength(1);
    expect(screen.getByText('Review|2:00 to 3:00 PM')).toBeTruthy();
    expect(screen.getAllByText('Trip|Ganztägig')).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Heute' })).toBeTruthy();
  });

  it('does not recompute the layout of 200 events on unrelated re-renders', () => {
    const many = Array.from({ length: 200 }, (_, index) =>
      event(`e${index}`, d(1 + (index % 28), 8 + (index % 8)), d(1 + (index % 28), 9 + (index % 8)))
    );
    const layoutMonth = jest.spyOn(rowLayout, 'layoutMonth');
    const { rerender } = render(<MonthView date={d(3)} events={many} locale="en-US" />);
    expect(layoutMonth).toHaveBeenCalledTimes(1);

    // New callback identities, a new but equal `date`, an unrelated prop.
    rerender(<MonthView date={d(3)} events={many} locale="en-US" onEventPress={() => {}} testID="month" />);
    rerender(<MonthView date={new Date(d(3))} events={many} locale="en-US" onDayPress={() => {}} />);
    expect(layoutMonth).toHaveBeenCalledTimes(1);

    rerender(<MonthView date={d(3)} events={[...many]} locale="en-US" />);
    expect(layoutMonth).toHaveBeenCalledTimes(2);
  });
});
