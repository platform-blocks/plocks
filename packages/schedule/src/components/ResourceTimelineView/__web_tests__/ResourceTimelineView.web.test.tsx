import React, { useState } from 'react';
import { act, fireEvent, render as rtlRender, screen, within } from '@testing-library/react';
import { PlocksProvider } from '@plocks/ui';

import type { ScheduleEvent } from '../../../core/types';
import type { ResourceEventChangeInfo } from '../../TimeGrid/types';
import { ResourceTimelineView } from '../ResourceTimelineView';
import type { ResourceTimelineViewProps } from '../types';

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
const EVENTS: ScheduleEvent[] = [
  { id: 1, title: 'Review', start: d(3, 14), end: d(3, 15), resourceId: 'a' },
  { id: 2, title: 'Offsite', start: d(3), end: d(3), allDay: true, resourceId: 'c' },
];

/** Applies drops and resizes, the way an application would. */
function Harness({ onChange, ...props }: Partial<ResourceTimelineViewProps> & { onChange: (info: ResourceEventChangeInfo) => void }) {
  const [events, setEvents] = useState(EVENTS);
  const apply = (info: ResourceEventChangeInfo) => {
    onChange(info);
    setEvents((current) =>
      current.map((event) =>
        event.id === info.event.id ? { ...event, start: info.start, end: info.end, resourceId: info.resourceId ?? undefined } : event
      )
    );
  };
  return (
    <ResourceTimelineView
      defaultDate={d(3)}
      events={events}
      resources={RESOURCES}
      locale="en-US"
      withEventsDragAndDrop
      withEventResize
      onEventDrop={apply}
      onEventResize={apply}
      {...props}
    />
  );
}

describe('ResourceTimelineView (react-native-web DOM)', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(d(3, 10, 15));
  });
  afterEach(() => {
    jest.useRealTimers();
    // DirectionProvider writes the direction to <html dir>; do not leak RTL into the next test.
    document.documentElement.removeAttribute('dir');
  });

  it('renders a labelled group per resource and a list of their names', () => {
    render(<ResourceTimelineView defaultDate={d(3)} events={EVENTS} resources={RESOURCES} locale="en-US" />);
    expect(screen.getAllByRole('group').map((node) => node.getAttribute('aria-label'))).toEqual(['Room A', 'Room B', 'Room C']);
    const names = screen.getByRole('list', { name: 'Resources' });
    expect(within(names).getAllByRole('listitem').map((node) => node.getAttribute('aria-label'))).toEqual(['Room A', 'Room B', 'Room C']);
    const roomA = screen.getByRole('group', { name: 'Room A' });
    expect(within(roomA).getByRole('button', { name: 'Review, Tuesday, March 3, 2:00 to 3:00 PM' })).toBeTruthy();
    expect(screen.getByLabelText('Current time, 10:15 AM')).toBeTruthy();
    // The axis labels are decoration: slots and events carry their own times.
    expect(screen.getByTestId('schedule-timeline-axis').getAttribute('aria-hidden')).toBe('true');
  });

  it('pins the resource names outside the horizontal scroller', () => {
    render(<ResourceTimelineView defaultDate={d(3)} events={EVENTS} resources={RESOURCES} locale="en-US" resourceColumnWidth={200} />);
    const body = screen.getByTestId('schedule-timeline-body');
    expect(within(body).queryByText('Room A')).toBeNull();
    expect(within(body).getAllByRole('group')).toHaveLength(3);
    expect(screen.getByTestId('schedule-resource-names').style.width).toBe('200px');
    expect(screen.getByTestId('schedule-timeline-rows').style.width).toBe('1536px');
  });

  it('moves an event to the neighbouring resource with Alt + up / down, and focus follows it', () => {
    const onChange = jest.fn();
    render(<Harness onChange={onChange} />);
    const review = screen.getByRole('button', { name: /^Review, .*Alt \+ up or down moves to another resource/ });
    act(() => review.focus());
    // There is no resource above the first one.
    press('ArrowUp', { altKey: true });
    expect(onChange).not.toHaveBeenCalled();
    press('ArrowDown', { altKey: true });
    expect(onChange).toHaveBeenLastCalledWith({
      event: EVENTS[0],
      start: d(3, 14),
      end: d(3, 15),
      resourceId: 'b',
      previousResourceId: 'a',
    });
    expect(within(screen.getByRole('group', { name: 'Room B' })).getByRole('button', { name: /^Review, / })).toBe(focused());
    expect(within(screen.getByRole('group', { name: 'Room A' })).queryByRole('button', { name: /^Review, / })).toBeNull();
    press('ArrowDown', { altKey: true });
    press('ArrowDown', { altKey: true });
    expect(onChange).toHaveBeenCalledTimes(2);
    expect(within(screen.getByRole('group', { name: 'Room C' })).getByRole('button', { name: /^Review, / })).toBe(focused());
  });

  it('moves and resizes in time with Alt + left / right', () => {
    const onChange = jest.fn();
    render(<Harness onChange={onChange} />);
    act(() => screen.getByRole('button', { name: /^Review, / }).focus());
    press('ArrowRight', { altKey: true });
    expect(onChange).toHaveBeenLastCalledWith({
      event: EVENTS[0],
      start: d(3, 15),
      end: d(3, 16),
      resourceId: 'a',
      previousResourceId: 'a',
    });
    expect(focused().getAttribute('aria-label')).toMatch(/^Review, Tuesday, March 3, 3:00 to 4:00 PM/);
    press('ArrowRight', { altKey: true, shiftKey: true });
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ start: d(3, 15), end: d(3, 17) }));
    press('ArrowLeft', { altKey: true, shiftKey: true });
    press('ArrowLeft', { altKey: true, shiftKey: true });
    // Never shorter than a slot: the second shrink changes nothing.
    expect(onChange).toHaveBeenCalledTimes(3);
    // Plain arrows and other modifiers are left alone.
    press('ArrowRight');
    press('ArrowRight', { altKey: true, ctrlKey: true });
    expect(onChange).toHaveBeenCalledTimes(3);
  });

  it('moves an all-day event by a day, and never resizes it', () => {
    const onChange = jest.fn();
    render(<Harness onChange={onChange} range="week" />);
    act(() => screen.getByRole('button', { name: /^Offsite, / }).focus());
    press('ArrowRight', { altKey: true });
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ start: d(4), end: d(4), resourceId: 'c' }));
    press('ArrowRight', { altKey: true, shiftKey: true });
    expect(onChange).toHaveBeenCalledTimes(1);
  });

  it('mirrors the time keys in RTL', () => {
    const onChange = jest.fn();
    render(<Harness onChange={onChange} />, { direction: { initialDirection: 'rtl' } });
    act(() => screen.getByRole('button', { name: /^Review, / }).focus());
    press('ArrowLeft', { altKey: true });
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ start: d(3, 15), end: d(3, 16) }));
  });

  it('has one slot tab stop and moves between slots and resources with the arrow keys', () => {
    const onSlotPress = jest.fn();
    render(<ResourceTimelineView defaultDate={d(3)} resources={RESOURCES} locale="en-US" onSlotPress={onSlotPress} />);
    const slots = screen.getAllByRole('button', { name: /^Create event/ });
    expect(slots).toHaveLength(72);
    expect(slots.filter((node) => node.tabIndex === 0).map((node) => node.getAttribute('aria-label'))).toEqual([
      'Create event, Room A, Tuesday, March 3, 2026, 12:00 AM',
    ]);
    act(() => slots[0].focus());
    press('ArrowRight');
    press('ArrowRight');
    press('ArrowDown');
    expect(focused().getAttribute('aria-label')).toBe('Create event, Room B, Tuesday, March 3, 2026, 2:00 AM');
    press('ArrowLeft');
    press('ArrowUp');
    press('ArrowUp');
    expect(focused().getAttribute('aria-label')).toBe('Create event, Room A, Tuesday, March 3, 2026, 1:00 AM');
    press('End');
    expect(focused().getAttribute('aria-label')).toBe('Create event, Room A, Tuesday, March 3, 2026, 11:00 PM');
    press('Home');
    expect(focused().getAttribute('aria-label')).toBe('Create event, Room A, Tuesday, March 3, 2026, 12:00 AM');
    act(() => {
      fireEvent.click(focused());
    });
    expect(onSlotPress).toHaveBeenCalledWith({ start: d(3, 0), end: d(3, 1), date: d(3), resourceId: 'a' });
  });
});
