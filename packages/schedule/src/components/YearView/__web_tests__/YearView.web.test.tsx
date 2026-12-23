import React from 'react';
import { act, fireEvent, render as rtlRender, screen, within } from '@testing-library/react';
import { PlocksProvider } from '@plocks/ui';

import { YearView } from '../YearView';

type ProviderProps = Partial<React.ComponentProps<typeof PlocksProvider>>;
const render = (ui: React.ReactElement, provider: ProviderProps = {}) =>
  rtlRender(<PlocksProvider {...provider}>{ui}</PlocksProvider>);
const focused = () => document.activeElement as HTMLElement;
const press = (key: string, init: Record<string, unknown> = {}) =>
  act(() => {
    fireEvent.keyDown(focused(), { key, ...init });
  });
const cell = (name: string) => screen.getByRole('gridcell', { name });
const label = () => focused().getAttribute('aria-label');

const d = (month: number, day: number, hours = 0, minutes = 0) => new Date(2026, month - 1, day, hours, minutes);
const EVENTS = [
  { id: 1, title: 'Review', start: d(3, 3, 14), end: d(3, 3, 15) },
  { id: 2, title: 'Trip', start: d(3, 30), end: d(4, 2), allDay: true },
];

describe('YearView (react-native-web DOM)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(d(3, 12, 10));
  });
  afterEach(() => {
    jest.useRealTimers();
    // DirectionProvider writes the direction to <html dir>; do not leak RTL into the next test.
    document.documentElement.removeAttribute('dir');
  });

  it('exposes a labelled grid per month with weekday headers and full-date cells', () => {
    render(<YearView defaultDate={d(3, 3)} events={EVENTS} locale="en-US" />);
    const grids = screen.getAllByRole('grid');
    expect(grids.map((grid) => grid.getAttribute('aria-label'))).toEqual([
      'January 2026', 'February 2026', 'March 2026', 'April 2026', 'May 2026', 'June 2026',
      'July 2026', 'August 2026', 'September 2026', 'October 2026', 'November 2026', 'December 2026',
    ]);
    const march = screen.getByRole('grid', { name: 'March 2026' });
    expect(within(march).getAllByRole('columnheader').map((node) => node.getAttribute('aria-label'))).toEqual([
      'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday',
    ]);
    expect(within(march).getAllByRole('columnheader').map((node) => node.textContent)).toEqual(['S', 'M', 'T', 'W', 'T', 'F', 'S']);
    // A header row and five weeks; 31 days, no cells for the neighbouring months.
    expect(within(march).getAllByRole('row')).toHaveLength(6);
    expect(within(march).getAllByRole('gridcell')).toHaveLength(31);
    expect(screen.getAllByRole('gridcell')).toHaveLength(365);
    expect(screen.getAllByRole('heading', { level: 3 })).toHaveLength(12);
  });

  it('carries the event count, today and the selection on the cells', () => {
    render(<YearView defaultDate={d(3, 3)} events={EVENTS} locale="en-US" />);
    const selected = cell('Tuesday, March 3, 2026, 1 event');
    expect(selected.getAttribute('aria-selected')).toBe('true');
    expect(cell('Thursday, March 12, 2026').getAttribute('aria-current')).toBe('date');
    expect(cell('Wednesday, April 1, 2026, 1 event').getAttribute('aria-selected')).not.toBe('true');
    expect(screen.getAllByTestId('schedule-year-dot')).toHaveLength(5);
  });

  it('has one tab stop for the whole year, on the selected day', () => {
    render(<YearView defaultDate={d(3, 3)} locale="en-US" />);
    const stops = screen.getAllByRole('gridcell').filter((node) => node.tabIndex === 0);
    expect(stops.map((node) => node.getAttribute('aria-label'))).toEqual(['Tuesday, March 3, 2026']);
  });

  it('moves by day and week with the arrow keys, across months', () => {
    render(<YearView defaultDate={d(3, 30)} locale="en-US" />);
    act(() => cell('Monday, March 30, 2026').focus());
    press('ArrowRight');
    press('ArrowRight');
    expect(label()).toBe('Wednesday, April 1, 2026');
    expect(focused().tabIndex).toBe(0);
    expect(screen.getAllByRole('gridcell').filter((node) => node.tabIndex === 0)).toHaveLength(1);
    press('ArrowLeft');
    expect(label()).toBe('Tuesday, March 31, 2026');
    press('ArrowDown');
    expect(label()).toBe('Tuesday, April 7, 2026');
    press('ArrowUp');
    press('ArrowUp');
    expect(label()).toBe('Tuesday, March 24, 2026');
  });

  it('moves to the ends of the week with Home / End and by month with PageUp / PageDown', () => {
    render(<YearView defaultDate={d(4, 1)} locale="en-US" />);
    act(() => cell('Wednesday, April 1, 2026').focus());
    // The first week of April holds Wednesday – Saturday.
    press('Home');
    expect(label()).toBe('Wednesday, April 1, 2026');
    press('End');
    expect(label()).toBe('Saturday, April 4, 2026');
    press('PageDown');
    expect(label()).toBe('Monday, May 4, 2026');
    press('PageUp');
    press('PageUp');
    expect(label()).toBe('Wednesday, March 4, 2026');
    press('Home');
    expect(label()).toBe('Sunday, March 1, 2026');
  });

  it('pages to the neighbouring year and keeps focus on the day', () => {
    const onDateChange = jest.fn();
    render(<YearView defaultDate={d(1, 3)} locale="en-US" onDateChange={onDateChange} />);
    act(() => cell('Saturday, January 3, 2026').focus());
    press('ArrowUp');
    expect(onDateChange).toHaveBeenLastCalledWith(new Date(2025, 11, 27));
    expect(screen.getByText('2025')).toBeTruthy();
    expect(label()).toBe('Saturday, December 27, 2025');
    press('ArrowDown');
    expect(label()).toBe('Saturday, January 3, 2026');
    expect(screen.getByText('2026')).toBeTruthy();
  });

  it('activates a day with Space and stops at min / max', () => {
    const onDatePress = jest.fn();
    render(<YearView defaultDate={d(3, 11)} locale="en-US" maxDate={d(3, 12)} onDatePress={onDatePress} />);
    act(() => cell('Wednesday, March 11, 2026').focus());
    press('ArrowRight');
    press('ArrowRight');
    expect(label()).toBe('Thursday, March 12, 2026');
    expect(cell('Friday, March 13, 2026').getAttribute('aria-disabled')).toBe('true');
    press(' ');
    expect(onDatePress).toHaveBeenCalledWith(d(3, 12));
    expect(cell('Thursday, March 12, 2026').getAttribute('aria-selected')).toBe('true');
  });

  it('skips hidden weekend columns', () => {
    render(<YearView defaultDate={d(3, 13)} locale="en-US" withWeekendDays={false} />);
    expect(within(screen.getByRole('grid', { name: 'March 2026' })).getAllByRole('columnheader')).toHaveLength(5);
    act(() => cell('Friday, March 13, 2026').focus());
    press('ArrowRight');
    expect(label()).toBe('Monday, March 16, 2026');
  });

  it('mirrors the arrow keys in RTL', () => {
    render(<YearView defaultDate={d(3, 11)} locale="en-US" />, { direction: { initialDirection: 'rtl' } });
    act(() => cell('Wednesday, March 11, 2026').focus());
    press('ArrowLeft');
    expect(label()).toBe('Thursday, March 12, 2026');
  });

  it('makes month titles buttons when they are pressable', () => {
    const onMonthPress = jest.fn();
    render(<YearView defaultDate={d(3, 3)} locale="en-US" onMonthPress={onMonthPress} />);
    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'July 2026' }));
    });
    expect(onMonthPress).toHaveBeenCalledWith(d(7, 1));
  });

  it('reads built-in strings from i18n resources and localizes names', () => {
    render(<YearView defaultDate={d(3, 3)} />, {
      locale: 'fr',
      i18nResources: { fr: { translation: { 'plocks.schedule.today': "Aujourd'hui" } } },
    });
    expect(screen.getByRole('button', { name: "Aujourd'hui" })).toBeTruthy();
    expect(screen.getByRole('grid', { name: 'mars 2026' })).toBeTruthy();
    // French weeks start on Monday.
    expect(within(screen.getByRole('grid', { name: 'mars 2026' })).getAllByRole('columnheader')[0].getAttribute('aria-label')).toBe('lundi');
  });
});
