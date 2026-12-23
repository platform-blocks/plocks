import React from 'react';
import { act, fireEvent, render as rtlRender, screen, within } from '@testing-library/react';
import { PlocksProvider } from '@plocks/ui';

import { ResourceDayView } from '../ResourceDayView';

type ProviderProps = Partial<React.ComponentProps<typeof PlocksProvider>>;
const render = (ui: React.ReactElement, provider: ProviderProps = {}) =>
  rtlRender(<PlocksProvider {...provider}>{ui}</PlocksProvider>);
const focused = () => document.activeElement as HTMLElement;
const press = (key: string, init: Record<string, unknown> = {}) =>
  act(() => {
    fireEvent.keyDown(focused(), { key, ...init });
  });

const d = (day: number, hours = 0, minutes = 0) => new Date(2026, 2, day, hours, minutes);
const RESOURCES = [
  { id: 'a', title: 'Room A' },
  { id: 'b', title: 'Room B' },
  { id: 'c', title: 'Room C' },
];
const EVENTS = [
  { id: 1, title: 'Review', start: d(3, 14), end: d(3, 15), resourceId: 'a' },
  { id: 2, title: 'Late', start: d(3, 16), end: d(3, 17), resourceId: 'c' },
];

describe('ResourceDayView (react-native-web DOM)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(d(3, 10, 15));
  });
  afterEach(() => {
    jest.useRealTimers();
    // DirectionProvider writes the direction to <html dir>; do not leak RTL into the next test.
    document.documentElement.removeAttribute('dir');
  });

  it('renders a labelled group per resource holding its events', () => {
    render(<ResourceDayView defaultDate={d(3)} events={EVENTS} resources={RESOURCES} locale="en-US" />);
    expect(screen.getAllByRole('group').map((node) => node.getAttribute('aria-label'))).toEqual([
      'Room A, Events on Tuesday, March 3, 2026',
      'Room B, Events on Tuesday, March 3, 2026',
      'Room C, Events on Tuesday, March 3, 2026',
    ]);
    const roomA = screen.getByRole('group', { name: 'Room A, Events on Tuesday, March 3, 2026' });
    expect(within(roomA).getByRole('button', { name: 'Review, Tuesday, March 3, 2:00 to 3:00 PM' })).toBeTruthy();
    expect(within(roomA).getByTestId('schedule-now-indicator')).toBeTruthy();
    expect(screen.getByLabelText('Room B')).toBeTruthy();
  });

  it('keeps the time gutter outside the horizontal scroller', () => {
    render(<ResourceDayView defaultDate={d(3)} events={EVENTS} resources={RESOURCES} locale="en-US" resourceColumnMinWidth={180} />);
    const scroller = screen.getByTestId('schedule-day-scroll');
    expect(within(scroller).queryByText('9 AM')).toBeNull();
    expect(screen.getByText('9 AM')).toBeTruthy();
    expect(within(scroller).getAllByRole('group')).toHaveLength(3);
    expect(screen.getByTestId('schedule-resource-column-a').style.minWidth).toBe('180px');
  });

  it('moves an event to the neighbouring resource with Alt + left / right', () => {
    const onEventDrop = jest.fn();
    render(
      <ResourceDayView defaultDate={d(3)} events={EVENTS} resources={RESOURCES} locale="en-US" withEventsDragAndDrop onEventDrop={onEventDrop} />
    );
    const review = screen.getByRole('button', { name: /^Review, .*Alt \+ arrow keys move/ });
    act(() => review.focus());
    press('ArrowRight', { altKey: true });
    expect(onEventDrop).toHaveBeenLastCalledWith({
      event: EVENTS[0],
      start: d(3, 14),
      end: d(3, 15),
      resourceId: 'b',
      previousResourceId: 'a',
    });
    // There is no resource before the first one, or after the last.
    press('ArrowLeft', { altKey: true });
    expect(onEventDrop).toHaveBeenCalledTimes(1);
    act(() => screen.getByRole('button', { name: /^Late, / }).focus());
    press('ArrowRight', { altKey: true });
    expect(onEventDrop).toHaveBeenCalledTimes(1);
    press('ArrowLeft', { altKey: true });
    expect(onEventDrop).toHaveBeenLastCalledWith(expect.objectContaining({ event: EVENTS[1], resourceId: 'b', previousResourceId: 'c' }));
  });

  it('moves and resizes in time with Alt + up / down, naming the resource', () => {
    const onEventDrop = jest.fn();
    const onEventResize = jest.fn();
    render(
      <ResourceDayView
        defaultDate={d(3)}
        events={EVENTS}
        resources={RESOURCES}
        locale="en-US"
        withEventsDragAndDrop
        withEventResize
        onEventDrop={onEventDrop}
        onEventResize={onEventResize}
      />
    );
    act(() => screen.getByRole('button', { name: /^Review, / }).focus());
    press('ArrowDown', { altKey: true });
    expect(onEventDrop).toHaveBeenCalledWith({
      event: EVENTS[0],
      start: d(3, 14, 30),
      end: d(3, 15, 30),
      resourceId: 'a',
      previousResourceId: 'a',
    });
    press('ArrowDown', { altKey: true, shiftKey: true });
    expect(onEventResize).toHaveBeenCalledWith({
      event: EVENTS[0],
      start: d(3, 14),
      end: d(3, 15, 30),
      resourceId: 'a',
      previousResourceId: 'a',
    });
  });

  it('mirrors the resource move in RTL', () => {
    const onEventDrop = jest.fn();
    render(
      <ResourceDayView defaultDate={d(3)} events={EVENTS} resources={RESOURCES} locale="en-US" withEventsDragAndDrop onEventDrop={onEventDrop} />,
      { direction: { initialDirection: 'rtl' } }
    );
    act(() => screen.getByRole('button', { name: /^Review, / }).focus());
    press('ArrowRight', { altKey: true });
    expect(onEventDrop).not.toHaveBeenCalled();
    press('ArrowLeft', { altKey: true });
    expect(onEventDrop).toHaveBeenCalledWith(expect.objectContaining({ resourceId: 'b', previousResourceId: 'a' }));
  });

  it('moves between resources and slots with the arrow keys', () => {
    const onSlotPress = jest.fn();
    render(<ResourceDayView defaultDate={d(3)} resources={RESOURCES} locale="en-US" slotDuration={60} onSlotPress={onSlotPress} />);
    const first = screen.getByRole('button', { name: 'Create event, Room A, Tuesday, March 3, 2026, 12:00 AM' });
    expect(first.tabIndex).toBe(0);
    expect(screen.getAllByRole('button', { name: /^Create event/ }).filter((node) => node.tabIndex === 0)).toHaveLength(1);
    act(() => first.focus());
    press('ArrowRight');
    press('ArrowRight');
    press('ArrowDown');
    expect(focused().getAttribute('aria-label')).toBe('Create event, Room C, Tuesday, March 3, 2026, 1:00 AM');
    press('ArrowRight');
    press('ArrowLeft');
    expect(focused().getAttribute('aria-label')).toBe('Create event, Room B, Tuesday, March 3, 2026, 1:00 AM');
    act(() => {
      fireEvent.click(focused());
    });
    expect(onSlotPress).toHaveBeenCalledWith({ start: d(3, 1), end: d(3, 2), date: d(3), resourceId: 'b' });
  });
});
