import React from 'react';
import { act, fireEvent, render as rtlRender, screen, within } from '@testing-library/react';
import { PlocksProvider } from '@plocks/ui';

import { WeekView } from '../WeekView';

type ProviderProps = Partial<React.ComponentProps<typeof PlocksProvider>>;
const render = (ui: React.ReactElement, provider: ProviderProps = {}) =>
  rtlRender(<PlocksProvider {...provider}>{ui}</PlocksProvider>);
const focused = () => document.activeElement as HTMLElement;
const press = (key: string, init: Record<string, unknown> = {}) =>
  act(() => {
    fireEvent.keyDown(focused(), { key, ...init });
  });

const d = (day: number, hours = 0, minutes = 0) => new Date(2026, 2, day, hours, minutes);
const EVENTS = [
  { id: 1, title: 'Review', start: d(3, 14), end: d(3, 15) },
  { id: 2, title: 'Trip', start: d(5), end: d(9), allDay: true },
];

describe('WeekView (react-native-web DOM)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(d(3, 10, 15));
  });
  afterEach(() => {
    jest.useRealTimers();
    // DirectionProvider writes the direction to <html dir>; do not leak RTL into the next test.
    document.documentElement.removeAttribute('dir');
  });

  it('renders a labelled group per day with today marked', () => {
    render(<WeekView defaultDate={d(3)} events={EVENTS} locale="en-US" />);
    expect(screen.getAllByRole('group', { name: /^Events on / })).toHaveLength(7);
    expect(screen.getByLabelText('Tuesday, March 3, 2026').getAttribute('aria-current')).toBe('date');
    expect(screen.getByLabelText('Wednesday, March 4, 2026').getAttribute('aria-current')).toBeNull();
    const tuesday = screen.getByRole('group', { name: 'Events on Tuesday, March 3, 2026' });
    expect(within(tuesday).getByRole('button', { name: 'Review, Tuesday, March 3, 2:00 to 3:00 PM' })).toBeTruthy();
    expect(within(tuesday).getByTestId('schedule-now-indicator')).toBeTruthy();
  });

  it('keeps the time gutter outside the horizontal scroller', () => {
    render(<WeekView defaultDate={d(3)} events={EVENTS} locale="en-US" dayColumnMinWidth={140} />);
    const scroller = screen.getByTestId('schedule-day-scroll');
    expect(within(scroller).queryByText('9 AM')).toBeNull();
    expect(screen.getByText('9 AM')).toBeTruthy();
    expect(within(scroller).getAllByRole('group')).toHaveLength(7);
    expect(screen.getByTestId('schedule-day-column-2026-03-03').style.minWidth).toBe('140px');
  });

  it('moves between days and slots with the arrow keys', () => {
    const onSlotPress = jest.fn();
    render(<WeekView defaultDate={d(3)} locale="en-US" slotDuration={60} onSlotPress={onSlotPress} />);
    const first = screen.getByRole('button', { name: 'Create event, Sunday, March 1, 2026, 12:00 AM' });
    expect(first.tabIndex).toBe(0);
    act(() => first.focus());
    press('ArrowRight');
    press('ArrowRight');
    press('ArrowDown');
    expect(focused().getAttribute('aria-label')).toBe('Create event, Tuesday, March 3, 2026, 1:00 AM');
    press('ArrowLeft');
    expect(focused().getAttribute('aria-label')).toBe('Create event, Monday, March 2, 2026, 1:00 AM');
    act(() => {
      fireEvent.click(focused());
    });
    expect(onSlotPress).toHaveBeenCalledWith({ start: d(2, 1), end: d(2, 2), date: d(2) });
  });

  it('mirrors horizontal keys in RTL, for slots and for moving events', () => {
    const onEventDrop = jest.fn();
    render(
      <WeekView
        defaultDate={d(3)}
        events={EVENTS}
        locale="en-US"
        slotDuration={60}
        onSlotPress={() => {}}
        withEventsDragAndDrop
        onEventDrop={onEventDrop}
      />,
      { direction: { initialDirection: 'rtl' } }
    );
    act(() => screen.getByRole('button', { name: 'Create event, Sunday, March 1, 2026, 12:00 AM' }).focus());
    press('ArrowLeft');
    expect(focused().getAttribute('aria-label')).toBe('Create event, Monday, March 2, 2026, 12:00 AM');

    act(() => screen.getByRole('button', { name: /^Review, / }).focus());
    press('ArrowLeft', { altKey: true });
    expect(onEventDrop).toHaveBeenLastCalledWith({ event: EVENTS[0], start: d(4, 14), end: d(4, 15) });
  });

  it('skips hidden weekend days when moving an event by keyboard', () => {
    const onEventDrop = jest.fn();
    const friday = [{ id: 7, title: 'Sync', start: d(6, 9), end: d(6, 10) }];
    render(
      <WeekView
        defaultDate={d(6)}
        events={friday}
        locale="en-US"
        firstDayOfWeek={3}
        withWeekendDays={false}
        withEventsDragAndDrop
        onEventDrop={onEventDrop}
      />
    );
    act(() => screen.getByRole('button', { name: /^Sync, / }).focus());
    press('ArrowRight', { altKey: true });
    expect(onEventDrop).toHaveBeenCalledWith({ event: friday[0], start: d(9, 9), end: d(9, 10) });
  });
});
