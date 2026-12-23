import React from 'react';
import { act, fireEvent, render as rtlRender, screen, within } from '@testing-library/react';
import { PlocksProvider } from '@plocks/ui';

import type { ScheduleViewType } from '../../../core/types';
import { Schedule } from '../Schedule';

const render = (ui: React.ReactElement) => rtlRender(<PlocksProvider>{ui}</PlocksProvider>);
const click = (node: HTMLElement) =>
  act(() => {
    fireEvent.click(node);
  });
const focused = () => document.activeElement as HTMLElement;

const d = (day: number, hours = 0, minutes = 0) => new Date(2026, 2, day, hours, minutes);
const RESOURCES = [
  { id: 'a', title: 'Room A' },
  { id: 'b', title: 'Room B' },
];
const EVENTS = [{ id: 1, title: 'Review', start: d(3, 14), end: d(3, 15), resourceId: 'a' }];
const ALL: ScheduleViewType[] = ['day', 'week', 'month', 'year', 'agenda', 'resource-day', 'resource-timeline'];

describe('Schedule: year and resource views (react-native-web DOM)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(d(3, 10, 15));
  });
  afterEach(() => jest.useRealTimers());

  it('switches to the year, the resource day and the timeline from the radio group', () => {
    render(<Schedule defaultDate={d(3)} events={EVENTS} resources={RESOURCES} locale="en-US" views={ALL} />);
    const switcher = screen.getByRole('radiogroup', { name: 'View' });
    expect(within(switcher).getAllByRole('radio')).toHaveLength(7);

    click(within(switcher).getByRole('radio', { name: 'Year' }));
    expect(screen.getAllByRole('grid')).toHaveLength(12);
    expect(screen.getByText('2026').getAttribute('aria-live')).toBe('polite');

    click(within(switcher).getByRole('radio', { name: 'Resources' }));
    expect(screen.getAllByRole('group', { name: /Events on Tuesday, March 3, 2026$/ })).toHaveLength(2);

    click(within(switcher).getByRole('radio', { name: 'Timeline' }));
    expect(screen.getByRole('list', { name: 'Resources' })).toBeTruthy();
    expect(within(screen.getByRole('group', { name: 'Room A' })).getByRole('button', { name: /^Review, / })).toBeTruthy();
  });

  it('opens a day of the year from the keyboard', () => {
    const onViewChange = jest.fn();
    render(<Schedule defaultDate={d(3)} defaultView="year" locale="en-US" views={ALL} onViewChange={onViewChange} />);
    act(() => screen.getByRole('gridcell', { name: 'Tuesday, March 3, 2026' }).focus());
    act(() => {
      fireEvent.keyDown(focused(), { key: 'ArrowDown' });
    });
    expect(focused().getAttribute('aria-label')).toBe('Tuesday, March 10, 2026');
    act(() => {
      fireEvent.keyDown(focused(), { key: ' ' });
    });
    expect(onViewChange).toHaveBeenCalledWith('day');
    expect(screen.getByText('Tuesday, March 10, 2026')).toBeTruthy();
  });
});
