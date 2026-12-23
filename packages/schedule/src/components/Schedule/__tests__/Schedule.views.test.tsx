import React from 'react';
import * as ReactNative from 'react-native';
import { fireEvent, render, screen, within } from '@testing-library/react-native';

import type { ScheduleEvent, ScheduleResource, ScheduleViewType } from '../../../core/types';
import { Schedule } from '../Schedule';

const d = (day: number, hours = 0, minutes = 0) => new Date(2026, 2, day, hours, minutes);
const RESOURCES: ScheduleResource[] = [
  { id: 'a', title: 'Room A' },
  { id: 'b', title: 'Room B' },
];
const EVENTS: ScheduleEvent[] = [
  { id: 1, title: 'Review', start: d(3, 14), end: d(3, 15), resourceId: 'a' },
  { id: 2, title: 'Loose', start: d(3, 9), end: d(3, 10) },
];
const ALL: ScheduleViewType[] = ['day', 'week', 'month', 'year', 'agenda', 'resource-day', 'resource-timeline'];

const dimensions = jest.spyOn(ReactNative.Dimensions, 'get');
const tab = (name: string) => screen.getByRole('radio', { name });
const tabs = () => screen.getAllByRole('radio').map((node) => node.props.accessibilityLabel ?? node.props['aria-label']);

describe('Schedule: year and resource views', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(d(3, 10, 15));
    dimensions.mockReturnValue({ width: 1280, height: 800, scale: 2, fontScale: 1 });
  });
  afterEach(() => jest.useRealTimers());
  afterAll(() => dimensions.mockRestore());

  it('does not offer the new views unless they are listed', () => {
    render(<Schedule defaultDate={d(3)} events={EVENTS} resources={RESOURCES} locale="en-US" />);
    expect(screen.getAllByRole('radio')).toHaveLength(4);
    expect(screen.queryByRole('radio', { name: 'Year' })).toBeNull();
    expect(screen.queryByRole('radio', { name: 'Timeline' })).toBeNull();
  });

  it('offers the resource views only while resources are set', () => {
    const { rerender } = render(<Schedule defaultDate={d(3)} events={EVENTS} locale="en-US" views={ALL} />);
    expect(screen.getAllByRole('radio')).toHaveLength(5);
    expect(tab('Year')).toBeTruthy();
    expect(screen.queryByRole('radio', { name: 'Resources' })).toBeNull();
    rerender(<Schedule defaultDate={d(3)} events={EVENTS} locale="en-US" views={ALL} resources={RESOURCES} />);
    expect(screen.getAllByRole('radio')).toHaveLength(7);
    expect(tab('Resources')).toBeTruthy();
    expect(tab('Timeline')).toBeTruthy();
  });

  it('falls back to another view when a resource view is asked for without resources', () => {
    render(<Schedule defaultDate={d(3)} events={EVENTS} locale="en-US" views={['week', 'resource-day']} view="resource-day" />);
    expect(screen.getByText('Mar 1 – Mar 7, 2026')).toBeTruthy();
    expect(screen.queryAllByRole('radio')).toHaveLength(0);
  });

  it('shows the year, steps by year, and opens a day from it', () => {
    const onViewChange = jest.fn();
    const onDateChange = jest.fn();
    const onDayPress = jest.fn();
    render(
      <Schedule
        defaultDate={d(3)}
        defaultView="year"
        events={EVENTS}
        locale="en-US"
        views={ALL}
        onViewChange={onViewChange}
        onDateChange={onDateChange}
        onDayPress={onDayPress}
      />
    );
    expect(screen.getByText('2026')).toBeTruthy();
    expect(screen.getAllByTestId(/^schedule-year-month-/)).toHaveLength(12);
    expect(screen.getByRole('button', { name: 'Tuesday, March 3, 2026, 2 events', selected: true })).toBeTruthy();
    // One header: the view's own is off.
    expect(screen.getAllByRole('button', { name: 'Next' })).toHaveLength(1);

    fireEvent.press(screen.getByRole('button', { name: 'Next' }));
    expect(onDateChange).toHaveBeenLastCalledWith(new Date(2027, 2, 3));
    expect(screen.getByText('2027')).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Today' }));

    fireEvent.press(screen.getByRole('button', { name: 'Friday, October 9, 2026' }));
    expect(onDayPress).toHaveBeenCalledWith(new Date(2026, 9, 9));
    expect(onViewChange).toHaveBeenLastCalledWith('day');
    expect(screen.getByText('Friday, October 9, 2026')).toBeTruthy();
    expect(screen.getAllByTestId(/^schedule-day-column-/)).toHaveLength(1);
  });

  it('opens the month from a day when asked to, and from a month title', () => {
    const onViewChange = jest.fn();
    const { unmount } = render(
      <Schedule defaultDate={d(3)} defaultView="year" locale="en-US" views={ALL} yearDayPressView="month" onViewChange={onViewChange} />
    );
    fireEvent.press(screen.getByRole('button', { name: 'Friday, October 9, 2026' }));
    expect(onViewChange).toHaveBeenLastCalledWith('month');
    expect(screen.getByText('October 2026')).toBeTruthy();
    unmount();

    render(<Schedule defaultDate={d(3)} defaultView="year" locale="en-US" views={ALL} onViewChange={onViewChange} />);
    fireEvent.press(screen.getByRole('button', { name: 'July 2026' }));
    expect(onViewChange).toHaveBeenLastCalledWith('month');
    expect(screen.getByText('July 2026')).toBeTruthy();
  });

  it('stays on the year when the target view is not offered', () => {
    const onViewChange = jest.fn();
    const onDateChange = jest.fn();
    render(
      <Schedule defaultDate={d(3)} locale="en-US" views={['year', 'week']} defaultView="year" onViewChange={onViewChange} onDateChange={onDateChange} />
    );
    fireEvent.press(screen.getByRole('button', { name: 'Friday, October 9, 2026' }));
    fireEvent.press(screen.getByRole('button', { name: 'July 2026' }));
    expect(onViewChange).not.toHaveBeenCalled();
    expect(onDateChange).toHaveBeenLastCalledWith(new Date(2026, 6, 1));
    expect(screen.getByText('2026')).toBeTruthy();
  });

  it('shows the resource day view with the shared time-grid props', () => {
    const onSlotPress = jest.fn();
    const onDateChange = jest.fn();
    render(
      <Schedule
        defaultDate={d(3)}
        defaultView="resource-day"
        events={EVENTS}
        resources={RESOURCES}
        locale="en-US"
        views={ALL}
        withUnassigned
        slotDuration={60}
        minTime="08:00"
        maxTime="18:00"
        onSlotPress={onSlotPress}
        onDateChange={onDateChange}
      />
    );
    expect(screen.getByText('Tuesday, March 3, 2026')).toBeTruthy();
    expect(screen.getAllByTestId(/^schedule-resource-column-/)).toHaveLength(3);
    expect(within(screen.getByTestId('schedule-resource-column-a')).getByText('Review')).toBeTruthy();
    expect(within(screen.getByTestId('schedule-resource-column-unassigned')).getByText('Loose')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /^Create event/ })).toHaveLength(30);
    fireEvent.press(screen.getByRole('button', { name: 'Create event, Room B, Tuesday, March 3, 2026, 9:00 AM' }));
    expect(onSlotPress).toHaveBeenCalledWith({ start: d(3, 9), end: d(3, 10), date: d(3), resourceId: 'b' });
    fireEvent.press(screen.getByRole('button', { name: 'Next' }));
    expect(onDateChange).toHaveBeenLastCalledWith(d(4));
  });

  it('shows the resource timeline and steps by its range', () => {
    const onDateChange = jest.fn();
    const { unmount } = render(
      <Schedule
        defaultDate={d(3)}
        defaultView="resource-timeline"
        events={EVENTS}
        resources={RESOURCES}
        locale="en-US"
        views={ALL}
        onDateChange={onDateChange}
      />
    );
    expect(screen.getByText('Tuesday, March 3, 2026')).toBeTruthy();
    expect(screen.getAllByTestId(/^schedule-resource-row-/)).toHaveLength(2);
    expect(within(screen.getByTestId('schedule-resource-row-a')).getByText('Review')).toBeTruthy();
    expect(screen.queryByText('Loose')).toBeNull();
    fireEvent.press(screen.getByRole('button', { name: 'Next' }));
    expect(onDateChange).toHaveBeenLastCalledWith(d(4));
    unmount();

    render(
      <Schedule
        defaultDate={d(3)}
        defaultView="resource-timeline"
        events={EVENTS}
        resources={RESOURCES}
        locale="en-US"
        views={ALL}
        onDateChange={onDateChange}
        maxDate={d(7)}
        resourceTimelineViewProps={{ range: 'week', slotWidth: 20 }}
      />
    );
    expect(screen.getByText('Mar 1 – Mar 7, 2026')).toBeTruthy();
    expect(StyleSheetWidth(screen.getByTestId('schedule-timeline-rows'))).toBe(7 * 24 * 20);
    expect(screen.getByRole('button', { name: 'Next', disabled: true })).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Previous' }));
    expect(onDateChange).toHaveBeenLastCalledWith(new Date(2026, 1, 24));
  });

  it('names the views from the labels', () => {
    render(
      <Schedule
        defaultDate={d(3)}
        locale="en-US"
        views={ALL}
        resources={RESOURCES}
        labels={{ year: 'Jahr', resourceDay: 'Räume', resourceTimeline: 'Zeitachse' }}
      />
    );
    expect(tabs()).toEqual(['Day', 'Week', 'Month', 'Jahr', 'Agenda', 'Räume', 'Zeitachse']);
  });
});

function StyleSheetWidth(element: { props: { style?: unknown } }) {
  return (ReactNative.StyleSheet.flatten(element.props.style as never) as Record<string, unknown>).width;
}
