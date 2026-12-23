import React from 'react';
import { act, fireEvent, render as rtlRender, screen } from '@testing-library/react';
import { PlocksProvider } from '@plocks/ui';

import { DayView } from '../DayView';

const render = (ui: React.ReactElement) => rtlRender(<PlocksProvider>{ui}</PlocksProvider>);
const focused = () => document.activeElement as HTMLElement;
const press = (key: string, init: Record<string, unknown> = {}) =>
  act(() => {
    fireEvent.keyDown(focused(), { key, ...init });
  });

const d = (day: number, hours = 0, minutes = 0) => new Date(2026, 2, day, hours, minutes);
const EVENTS = [
  { id: 1, title: 'Review', start: d(3, 14), end: d(3, 15) },
  { id: 2, title: 'Design', start: d(3, 14, 30), end: d(3, 16) },
  { id: 3, title: 'Holiday', start: d(3), end: d(3), allDay: true },
];
const REVIEW = 'Review, Tuesday, March 3, 2:00 to 3:00 PM';
const box = (id: number) => screen.getByTestId(`schedule-event-${id}`);

describe('DayView (react-native-web DOM)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(d(3, 10, 15));
  });
  afterEach(() => jest.useRealTimers());

  it('lays out overlapping events in columns on the time grid', () => {
    render(<DayView defaultDate={d(3)} events={EVENTS} locale="en-US" />);
    expect(box(1).style.top).toBe('672px');
    expect(box(1).style.height).toBe('48px');
    expect(box(1).style.width).toBe('50%');
    expect(box(2).style.top).toBe('696px');
    expect(box(2).style.width).toBe('50%');
    expect(screen.getByRole('group', { name: 'Events on Tuesday, March 3, 2026' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Holiday, Tuesday, March 3, All day' })).toBeTruthy();
    expect(screen.getByLabelText('Current time, 10:15 AM')).toBeTruthy();
  });

  it('makes slots keyboard reachable: one tab stop, arrows move, Enter creates', () => {
    const onSlotPress = jest.fn();
    render(<DayView defaultDate={d(3)} locale="en-US" slotDuration={60} minTime="08:00" maxTime="12:00" onSlotPress={onSlotPress} />);
    const slots = screen.getAllByRole('button', { name: /^Create event/ });
    expect(slots).toHaveLength(4);
    expect(slots.map((node) => node.tabIndex)).toEqual([0, -1, -1, -1]);
    act(() => slots[0].focus());
    press('ArrowDown');
    press('ArrowDown');
    expect(focused().getAttribute('aria-label')).toBe('Create event, Tuesday, March 3, 2026, 10:00 AM');
    press('End');
    expect(focused().getAttribute('aria-label')).toBe('Create event, Tuesday, March 3, 2026, 11:00 AM');
    press('Home');
    act(() => {
      fireEvent.click(focused());
    });
    expect(onSlotPress).toHaveBeenCalledWith({ start: d(3, 8), end: d(3, 9), date: d(3) });
  });

  it('has no slot buttons without onSlotPress', () => {
    render(<DayView defaultDate={d(3)} locale="en-US" />);
    expect(screen.queryAllByRole('button', { name: /^Create event/ })).toHaveLength(0);
  });

  it('moves and resizes events from the keyboard', () => {
    const onEventDrop = jest.fn();
    const onEventResize = jest.fn();
    render(
      <DayView
        defaultDate={d(3)}
        events={EVENTS}
        locale="en-US"
        withEventsDragAndDrop
        withEventResize
        onEventDrop={onEventDrop}
        onEventResize={onEventResize}
      />
    );
    const review = screen.getByRole('button', {
      name: `${REVIEW}. Alt + arrow keys move, Alt + Shift + up or down resizes`,
    });
    act(() => review.focus());

    press('ArrowDown');
    expect(onEventDrop).not.toHaveBeenCalled();
    press('ArrowDown', { altKey: true });
    expect(onEventDrop).toHaveBeenLastCalledWith({ event: EVENTS[0], start: d(3, 14, 30), end: d(3, 15, 30) });
    press('ArrowUp', { altKey: true });
    expect(onEventDrop).toHaveBeenLastCalledWith({ event: EVENTS[0], start: d(3, 13, 30), end: d(3, 14, 30) });
    // A day view shows one column; the keyboard still moves to the next day.
    press('ArrowRight', { altKey: true });
    expect(onEventDrop).toHaveBeenLastCalledWith({ event: EVENTS[0], start: d(4, 14), end: d(4, 15) });

    press('ArrowDown', { altKey: true, shiftKey: true });
    expect(onEventResize).toHaveBeenLastCalledWith({ event: EVENTS[0], start: d(3, 14), end: d(3, 15, 30) });
    press('ArrowUp', { altKey: true, shiftKey: true });
    expect(onEventResize).toHaveBeenLastCalledWith({ event: EVENTS[0], start: d(3, 14), end: d(3, 14, 30) });
    expect(onEventDrop).toHaveBeenCalledTimes(3);
  });

  it('does not add keyboard dragging unless enabled', () => {
    const onEventDrop = jest.fn();
    render(<DayView defaultDate={d(3)} events={EVENTS} locale="en-US" onEventDrop={onEventDrop} />);
    act(() => screen.getByRole('button', { name: REVIEW }).focus());
    press('ArrowDown', { altKey: true });
    expect(onEventDrop).not.toHaveBeenCalled();
  });
});
