import React from 'react';
import { act, fireEvent, render as rtlRender, screen } from '@testing-library/react';
import { PlocksProvider } from '@plocks/ui';

import { Schedule } from '../Schedule';

const render = (ui: React.ReactElement) => rtlRender(<PlocksProvider>{ui}</PlocksProvider>);
const setWidth = (width: number) =>
  act(() => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: width });
    window.dispatchEvent(new Event('resize'));
    // The viewport store coalesces resizes into one animation frame.
    jest.advanceTimersByTime(50);
  });

const d = (day: number, hours = 0, minutes = 0) => new Date(2026, 2, day, hours, minutes);
const EVENTS = [
  { id: 1, title: 'Review', start: d(3, 14), end: d(3, 15) },
  { id: 2, title: 'Trip', start: d(5), end: d(6), allDay: true },
];
const click = (node: HTMLElement) =>
  act(() => {
    fireEvent.click(node);
  });

describe('Schedule (react-native-web DOM)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(d(3, 10, 15));
    setWidth(1280);
  });
  afterEach(() => {
    setWidth(1024);
    jest.useRealTimers();
  });

  it('offers the views in a labelled radio group and announces the title', () => {
    render(<Schedule defaultDate={d(3)} events={EVENTS} locale="en-US" />);
    expect(screen.getByRole('radiogroup', { name: 'View' })).toBeTruthy();
    expect(screen.getAllByRole('radio').map((node) => node.getAttribute('aria-label') ?? node.textContent)).toHaveLength(4);
    for (const name of ['Day', 'Week', 'Month', 'Agenda']) expect(screen.getByRole('radio', { name })).toBeTruthy();
    expect(screen.getByRole('radio', { name: 'Month' }).getAttribute('aria-checked')).toBe('true');
    expect(screen.getByText('March 2026').getAttribute('aria-live')).toBe('polite');
    expect(screen.getByRole('grid', { name: 'March 2026' })).toBeTruthy();
  });

  it('switches between the views', () => {
    render(<Schedule defaultDate={d(3)} events={EVENTS} locale="en-US" />);
    click(screen.getByRole('radio', { name: 'Week' }));
    expect(screen.getAllByRole('group', { name: /^Events on / })).toHaveLength(7);
    expect(screen.queryByRole('grid')).toBeNull();
    click(screen.getByRole('radio', { name: 'Agenda' }));
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(3);
    click(screen.getByRole('radio', { name: 'Day' }));
    expect(screen.getAllByRole('group', { name: /^Events on / })).toHaveLength(1);
    expect(screen.getByText('Tuesday, March 3, 2026')).toBeTruthy();
  });

  it('follows the viewport: month grid when wide, phone layout when narrow', () => {
    render(<Schedule defaultDate={d(3)} events={EVENTS} locale="en-US" />);
    expect(screen.queryByText('Tuesday, March 3')).toBeNull();
    expect(screen.queryAllByTestId('schedule-day-dot')).toHaveLength(0);
    setWidth(390);
    expect(screen.getByText('Tuesday, March 3')).toBeTruthy();
    expect(screen.getAllByTestId('schedule-day-dot').length).toBeGreaterThan(0);
    expect(screen.getByRole('gridcell', { name: 'Tuesday, March 3, 2026, 1 event' }).getAttribute('aria-selected')).toBe('true');
  });

  it('keeps the selected day and the header in step in the phone layout', () => {
    render(<Schedule defaultDate={d(3)} events={EVENTS} locale="en-US" compact />);
    click(screen.getByRole('gridcell', { name: 'Thursday, March 5, 2026, 1 event' }));
    expect(screen.getByText('Thursday, March 5')).toBeTruthy();
    click(screen.getByRole('button', { name: 'Today' }));
    expect(screen.getByText('Tuesday, March 3')).toBeTruthy();
    click(screen.getByRole('radio', { name: 'Day' }));
    expect(screen.getByText('Tuesday, March 3, 2026')).toBeTruthy();
  });
});
