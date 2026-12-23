import React from 'react';
import { StyleSheet } from 'react-native';
import { fireEvent, render, screen, within } from '@testing-library/react-native';

import type { ScheduleEvent } from '../../../core/types';
import * as year from '../../../core/year';
import { YearView } from '../YearView';

const d = (month: number, day: number, hours = 0, minutes = 0) => new Date(2026, month - 1, day, hours, minutes);
const EVENTS: ScheduleEvent[] = [
  { id: 1, title: 'Review', start: d(3, 3, 14), end: d(3, 3, 15) },
  { id: 2, title: 'Standup', start: d(3, 3, 9), end: d(3, 3, 9, 30) },
  { id: 3, title: 'Trip', start: d(7, 30), end: d(8, 2), allDay: true },
];

const flat = (element: { props: { style?: unknown } }) => StyleSheet.flatten(element.props.style as never) as Record<string, unknown>;
/** The nearest ancestor whose flattened style satisfies `match`. */
const closest = (node: any, match: (style: Record<string, unknown>) => boolean): any => {
  for (let current = node; current; current = current.parent) {
    if (typeof current.type === 'string' && match(flat(current) ?? {})) return current;
  }
  return null;
};
const month = (index: number) => screen.getByTestId(`schedule-year-month-${index}`);
const layout = (width: number) =>
  fireEvent(screen.getByTestId('year'), 'layout', { nativeEvent: { layout: { x: 0, y: 0, width, height: 900 } } });

describe('YearView', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(d(3, 12, 10));
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  it('renders the twelve months of the year with every day once', () => {
    render(<YearView defaultDate={d(3, 3)} locale="en-US" />);
    expect(screen.getByText('2026')).toBeTruthy();
    expect(screen.getAllByTestId(/^schedule-year-month-/)).toHaveLength(12);
    expect(within(month(1)).getByText('January')).toBeTruthy();
    expect(within(month(12)).getByText('December')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: /, 2026/ })).toHaveLength(365);
    expect(within(month(2)).getAllByRole('button')).toHaveLength(28);
    expect(screen.getAllByRole('heading')).toHaveLength(12);
    expect(screen.getByRole('heading', { name: 'March 2026' })).toBeTruthy();
  });

  it('marks days that have events and reads their count', () => {
    render(<YearView defaultDate={d(1, 15)} events={EVENTS} locale="en-US" />);
    expect(screen.getByRole('button', { name: 'Tuesday, March 3, 2026, 2 events' })).toBeTruthy();
    expect(within(month(3)).getAllByTestId('schedule-year-dot')).toHaveLength(1);
    // The trip runs July 30 – August 2.
    expect(within(month(7)).getAllByTestId('schedule-year-dot')).toHaveLength(2);
    expect(within(month(8)).getAllByTestId('schedule-year-dot')).toHaveLength(2);
    expect(screen.getByRole('button', { name: 'Saturday, August 1, 2026, 1 event' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Monday, August 3, 2026' })).toBeTruthy();
    expect(screen.getAllByTestId('schedule-year-dot')).toHaveLength(5);
  });

  it('marks today and the selected day', () => {
    const { rerender } = render(<YearView date={d(3, 3)} locale="en-US" />);
    expect(screen.getByRole('button', { name: 'Tuesday, March 3, 2026', selected: true })).toBeTruthy();
    expect(screen.getAllByRole('button', { selected: true })).toHaveLength(1);
    const ring = (name: string) =>
      closest(within(screen.getByRole('button', { name })).getByText(/\d+/), (style) => style.borderRadius !== undefined);
    expect(flat(ring('Thursday, March 12, 2026')).borderWidth).toBe(1.5);
    expect(flat(ring('Friday, March 13, 2026')).borderWidth).toBeUndefined();

    rerender(<YearView date={d(3, 3)} selectedDate={d(6, 1)} locale="en-US" highlightToday={false} />);
    expect(screen.getByRole('button', { name: 'Monday, June 1, 2026', selected: true })).toBeTruthy();
    expect(screen.getAllByRole('button', { selected: true })).toHaveLength(1);
    rerender(<YearView date={d(3, 3)} selectedDate={null} locale="en-US" />);
    expect(screen.queryAllByRole('button', { selected: true })).toHaveLength(0);
  });

  it('reports day and month presses and selects the pressed day', () => {
    const onDatePress = jest.fn();
    const onMonthPress = jest.fn();
    const onDateChange = jest.fn();
    render(
      <YearView defaultDate={d(3, 3)} locale="en-US" onDatePress={onDatePress} onMonthPress={onMonthPress} onDateChange={onDateChange} />
    );
    fireEvent.press(screen.getByRole('button', { name: 'Friday, October 9, 2026' }));
    expect(onDatePress).toHaveBeenCalledWith(d(10, 9));
    expect(onDateChange).toHaveBeenCalledWith(d(10, 9));
    expect(screen.getByRole('button', { name: 'Friday, October 9, 2026', selected: true })).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'May 2026' }));
    expect(onMonthPress).toHaveBeenCalledWith(d(5, 1));
  });

  it('only makes month titles pressable when onMonthPress is given', () => {
    render(<YearView defaultDate={d(3, 3)} locale="en-US" />);
    expect(screen.queryByRole('button', { name: 'May 2026' })).toBeNull();
    expect(screen.getByRole('heading', { name: 'May 2026' })).toBeTruthy();
  });

  it('fits 4, 3, 2 or 1 columns to its measured width', () => {
    render(<YearView defaultDate={d(3, 3)} locale="en-US" testID="year" />);
    const width = () => parseFloat(flat(month(1)).width as string);
    layout(1200);
    expect(width()).toBeCloseTo(25);
    layout(800);
    expect(width()).toBeCloseTo(100 / 3);
    layout(500);
    expect(width()).toBeCloseTo(50);
    layout(360);
    expect(width()).toBeCloseTo(100);
  });

  it('takes an explicit column count and month width', () => {
    const { rerender } = render(<YearView defaultDate={d(3, 3)} locale="en-US" columns={2} testID="year" />);
    layout(1600);
    expect(flat(month(1)).width).toBe('50%');
    rerender(<YearView defaultDate={d(3, 3)} locale="en-US" monthMinWidth={400} testID="year" />);
    expect(parseFloat(flat(month(1)).width as string)).toBeCloseTo(100 / 3);
  });

  it('starts weeks on firstDayOfWeek or the locale default, with localized names', () => {
    const firstRow = () => {
      const days = within(month(3)).getAllByRole('button');
      // The first row of March holds the days before the first week break.
      return days.slice(0, 7).map((node) => String(node.props.accessibilityLabel).split(',')[0]);
    };
    const { unmount } = render(<YearView defaultDate={d(3, 3)} locale="en-US" />);
    // March 1, 2026 is a Sunday: a Sunday-first row is full.
    expect(firstRow()).toEqual(['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']);
    unmount();

    render(<YearView defaultDate={d(3, 3)} locale="de-DE" />);
    expect(within(month(3)).getByText('März')).toBeTruthy();
    // Monday first: Sunday the 1st sits alone at the end of the first row.
    expect(screen.getByRole('button', { name: 'Sonntag, 1. März 2026' })).toBeTruthy();
    const row = closest(screen.getByRole('button', { name: 'Sonntag, 1. März 2026' }), (style) => style.flexDirection === 'row');
    expect(within(row).getAllByRole('button')).toHaveLength(1);
  });

  it('hides weekend days', () => {
    render(<YearView defaultDate={d(3, 3)} locale="en-US" withWeekendDays={false} />);
    expect(screen.queryByRole('button', { name: 'Sunday, March 1, 2026' })).toBeNull();
    expect(screen.getAllByRole('button', { name: /, 2026/ })).toHaveLength(261);
  });

  it('pages by year and stops at min / max', () => {
    const onDateChange = jest.fn();
    render(
      <YearView defaultDate={d(3, 3)} locale="en-US" onDateChange={onDateChange} minDate={d(2, 10)} maxDate={new Date(2027, 5, 1)} />
    );
    expect(screen.getByRole('button', { name: 'Previous', disabled: true })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Monday, February 9, 2026', disabled: true })).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Next' }));
    expect(onDateChange).toHaveBeenLastCalledWith(new Date(2027, 2, 3));
    expect(screen.getByText('2027')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Next', disabled: true })).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Today' }));
    expect(screen.getByText('2026')).toBeTruthy();
  });

  it('can hide its header', () => {
    render(<YearView defaultDate={d(3, 3)} locale="en-US" withHeader={false} />);
    expect(screen.queryByRole('button', { name: 'Today' })).toBeNull();
  });

  it('indexes 3000 events once and not again on unrelated re-renders', () => {
    const many: ScheduleEvent[] = Array.from({ length: 3000 }, (_, index) => ({
      id: index,
      title: `Event ${index}`,
      start: d(1, 1 + (index % 300), 8 + (index % 9)),
      end: d(1, 1 + (index % 300), 9 + (index % 9)),
    }));
    const count = jest.spyOn(year, 'countEventsByDay');
    const months = jest.spyOn(year, 'getYearMonths');
    const { rerender } = render(<YearView date={d(3, 3)} events={many} locale="en-US" testID="year" />);
    expect(count).toHaveBeenCalledTimes(1);
    expect(screen.getAllByTestId('schedule-year-dot')).toHaveLength(300);
    expect(screen.getByRole('button', { name: 'Thursday, January 1, 2026, 10 events' })).toBeTruthy();

    // New callback identities, another day of the same year, a resize.
    rerender(<YearView date={new Date(d(3, 3))} events={many} locale="en-US" onDatePress={() => {}} testID="year" />);
    rerender(<YearView date={d(9, 20)} events={many} locale="en-US" testID="year" />);
    layout(700);
    expect(count).toHaveBeenCalledTimes(1);
    expect(months).toHaveBeenCalledTimes(1);

    rerender(<YearView date={new Date(2027, 0, 5)} events={many} locale="en-US" testID="year" />);
    expect(count).toHaveBeenCalledTimes(2);
    rerender(<YearView date={new Date(2027, 0, 5)} events={[...many]} locale="en-US" testID="year" />);
    expect(count).toHaveBeenCalledTimes(3);
  });
});
