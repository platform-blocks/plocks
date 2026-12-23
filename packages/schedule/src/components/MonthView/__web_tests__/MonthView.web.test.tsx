import React from 'react';
import { act, fireEvent, render as rtlRender, screen, within } from '@testing-library/react';
import { PlocksProvider } from '@plocks/ui';

import { MonthView } from '../MonthView';

type ProviderProps = Partial<React.ComponentProps<typeof PlocksProvider>>;
const render = (ui: React.ReactElement, provider: ProviderProps = {}) =>
  rtlRender(<PlocksProvider {...provider}>{ui}</PlocksProvider>);
const focused = () => document.activeElement as HTMLElement;
const press = (key: string, init: Record<string, unknown> = {}) =>
  act(() => {
    fireEvent.keyDown(focused(), { key, ...init });
  });
const cell = (name: string) => screen.getByRole('gridcell', { name });

const d = (day: number, hours = 0, minutes = 0) => new Date(2026, 2, day, hours, minutes);
const EVENTS = [
  { id: 1, title: 'Review', start: d(3, 14), end: d(3, 15) },
  { id: 2, title: 'Trip', start: d(5), end: d(10), allDay: true, color: 'success' },
  { id: 3, title: 'Custom', start: d(12, 9), end: d(12, 10), color: '#ffe066' },
];

describe('MonthView (react-native-web DOM)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(d(12, 10));
  });
  afterEach(() => {
    jest.useRealTimers();
    // DirectionProvider writes the direction to <html dir>; do not leak RTL into the next test.
    document.documentElement.removeAttribute('dir');
  });

  it('exposes a labelled grid of weeks, weekday headers and full-date cells', () => {
    render(<MonthView defaultDate={d(3)} events={EVENTS} locale="en-US" />);
    const grid = screen.getByRole('grid', { name: 'March 2026' });
    // One header row and five week rows.
    expect(within(grid).getAllByRole('row')).toHaveLength(6);
    expect(within(grid).getAllByRole('columnheader').map((node) => node.getAttribute('aria-label'))).toEqual([
      'Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday',
    ]);
    expect(within(grid).getAllByRole('gridcell')).toHaveLength(35);
    expect(cell('Thursday, March 12, 2026, 1 event').getAttribute('aria-current')).toBe('date');
    expect(cell('Tuesday, March 3, 2026, 1 event').getAttribute('aria-current')).toBeNull();
  });

  it('makes every event a focusable button with its full name', () => {
    render(<MonthView defaultDate={d(3)} events={EVENTS} locale="en-US" />);
    const review = screen.getByRole('button', { name: 'Review, Tuesday, March 3, 2:00 to 3:00 PM' });
    expect(review.tabIndex).toBe(0);
    expect(screen.getAllByRole('button', { name: 'Trip, Thursday, March 5 to Tuesday, March 10, All day' })).toHaveLength(2);
  });

  it('positions multi-day bars by column and lane', () => {
    render(<MonthView defaultDate={d(3)} events={EVENTS} locale="en-US" />);
    const [firstWeek, secondWeek] = screen
      .getAllByRole('button', { name: 'Trip, Thursday, March 5 to Tuesday, March 10, All day' })
      .map((node) => node.parentElement as HTMLElement);
    // Thursday – Saturday, then Sunday – Tuesday.
    // (jsdom drops the logical `inset-inline-start` offset; the native suite covers it.)
    expect(parseFloat(firstWeek.style.width)).toBeCloseTo((3 / 7) * 100, 1);
    expect(parseFloat(secondWeek.style.width)).toBeCloseTo((3 / 7) * 100, 1);
    expect(firstWeek.style.top).toBe('0px');
  });

  it('has one tab stop and moves focus with the arrow keys, Home and End', () => {
    render(<MonthView defaultDate={d(11)} events={EVENTS} locale="en-US" />);
    const start = cell('Wednesday, March 11, 2026');
    expect(start.tabIndex).toBe(0);
    expect(screen.getAllByRole('gridcell').filter((node) => node.tabIndex === 0)).toHaveLength(1);
    act(() => start.focus());

    press('ArrowRight');
    expect(focused().getAttribute('aria-label')).toBe('Thursday, March 12, 2026, 1 event');
    press('ArrowDown');
    expect(focused().getAttribute('aria-label')).toBe('Thursday, March 19, 2026');
    press('ArrowLeft');
    press('ArrowUp');
    expect(focused().getAttribute('aria-label')).toBe('Wednesday, March 11, 2026');
    press('Home');
    expect(focused().getAttribute('aria-label')).toBe('Sunday, March 8, 2026, 1 event');
    press('End');
    expect(focused().getAttribute('aria-label')).toBe('Saturday, March 14, 2026');
    expect(focused().tabIndex).toBe(0);
  });

  it('pages to the next month from the keyboard and keeps focus on the day', () => {
    const onDateChange = jest.fn();
    render(<MonthView defaultDate={d(30)} locale="en-US" onDateChange={onDateChange} />);
    act(() => cell('Monday, March 30, 2026').focus());
    press('ArrowDown');
    expect(onDateChange).toHaveBeenLastCalledWith(new Date(2026, 3, 6));
    expect(screen.getByRole('grid', { name: 'April 2026' })).toBeTruthy();
    expect(focused().getAttribute('aria-label')).toBe('Monday, April 6, 2026');
    press('PageUp');
    expect(focused().getAttribute('aria-label')).toBe('Friday, March 6, 2026');
  });

  it('activates a day with Space and stops at min / max', () => {
    const onDayPress = jest.fn();
    render(<MonthView defaultDate={d(11)} locale="en-US" maxDate={d(12)} onDayPress={onDayPress} />);
    act(() => cell('Wednesday, March 11, 2026').focus());
    press('ArrowRight');
    press('ArrowRight');
    expect(focused().getAttribute('aria-label')).toBe('Thursday, March 12, 2026');
    expect(cell('Friday, March 13, 2026').getAttribute('aria-disabled')).toBe('true');
    press(' ');
    expect(onDayPress).toHaveBeenCalledWith(d(12));
  });

  it('skips hidden weekend columns', () => {
    render(<MonthView defaultDate={d(13)} locale="en-US" withWeekendDays={false} />);
    expect(screen.getAllByRole('columnheader')).toHaveLength(5);
    act(() => cell('Friday, March 13, 2026').focus());
    press('ArrowRight');
    expect(focused().getAttribute('aria-label')).toBe('Monday, March 16, 2026');
  });

  it('mirrors the arrow keys in RTL', () => {
    render(<MonthView defaultDate={d(11)} locale="en-US" />, { direction: { initialDirection: 'rtl' } });
    act(() => cell('Wednesday, March 11, 2026').focus());
    press('ArrowLeft');
    expect(focused().getAttribute('aria-label')).toBe('Thursday, March 12, 2026');
  });

  it('opens the overflow list as a dialog', () => {
    const busy = ['a', 'b', 'c', 'd'].map((id, index) => ({ id, title: id, start: d(3, 9 + index), end: d(3, 10 + index) }));
    render(<MonthView defaultDate={d(3)} events={busy} locale="en-US" maxEventsPerDay={2} />);
    const more = screen.getByRole('button', { name: 'Show 2 more events on Tuesday, March 3, 2026' });
    expect(more.getAttribute('aria-haspopup')).toBe('dialog');
    act(() => {
      fireEvent.click(more);
    });
    const dialog = screen.getAllByRole('dialog').find((node) => node.getAttribute('aria-modal') === 'true')!;
    expect(within(dialog).getByText('Events on Tuesday, March 3, 2026')).toBeTruthy();
    expect(within(dialog).getAllByRole('button', { name: /Tuesday, March 3, / })).toHaveLength(4);
  });

  it('keeps event text readable on palette and custom colors, in light and dark', () => {
    const colors = (scheme: 'light' | 'dark') => {
      const view = render(<MonthView defaultDate={d(3)} events={EVENTS} locale="en-US" />, { colorSchemeMode: scheme });
      const chip = screen.getByRole('button', { name: 'Custom, Thursday, March 12, 9:00 to 10:00 AM' });
      const result = {
        fill: chip.style.backgroundColor,
        text: (within(chip).getByText('Custom') as HTMLElement).style.color,
        day: (within(cell('Wednesday, March 4, 2026')).getByText('4') as HTMLElement).style.color,
      };
      view.unmount();
      return result;
    };
    const light = colors('light');
    const dark = colors('dark');
    // A pale yellow fill takes dark text in both schemes, whatever the theme's own text color is.
    const luminance = (rgb: string) => {
      const [r, g, b] = rgb.match(/\d+/g)!.map(Number);
      return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    };
    expect(light.fill).toBe('rgb(255, 224, 102)');
    expect(dark.fill).toBe('rgb(255, 224, 102)');
    expect(luminance(light.text)).toBeLessThan(0.2);
    expect(luminance(dark.text)).toBeLessThan(0.2);
    // Day numbers follow the theme.
    expect(light.day).not.toBe('');
    expect(light.day).not.toBe(dark.day);
  });

  it('reads built-in strings from i18n resources, with `labels` on top', () => {
    render(<MonthView defaultDate={d(3)} locale="en-US" labels={{ next: 'Weiter' }} />, {
      locale: 'de',
      i18nResources: { de: { translation: { 'plocks.schedule.today': 'Heute', 'plocks.schedule.next': 'Nächster' } } },
    });
    expect(screen.getByRole('button', { name: 'Heute' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Weiter' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Previous' })).toBeTruthy();
  });
});
