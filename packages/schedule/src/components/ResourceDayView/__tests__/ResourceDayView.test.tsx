import React from 'react';
import { PanResponder, StyleSheet } from 'react-native';
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';

import * as timeGrid from '../../../core/timeGrid';
import type { ScheduleEvent, ScheduleResource } from '../../../core/types';
import { ResourceDayView } from '../ResourceDayView';

const d = (day: number, hours = 0, minutes = 0) => new Date(2026, 2, day, hours, minutes);
const RESOURCES: ScheduleResource[] = [
  { id: 'a', title: 'Room A', color: 'success' },
  { id: 'b', title: 'Room B' },
  { id: 'c', title: 'Room C' },
];
const EVENTS: ScheduleEvent[] = [
  { id: 1, title: 'Review', start: d(3, 14), end: d(3, 15), resourceId: 'a' },
  { id: 2, title: 'Sync', start: d(3, 14, 30), end: d(3, 16), resourceIds: ['a', 'b'] },
  { id: 3, title: 'Loose', start: d(3, 9), end: d(3, 10) },
  { id: 4, title: 'Offsite', start: d(3), end: d(3), allDay: true, resourceId: 'c' },
  { id: 5, title: 'Other day', start: d(4, 9), end: d(4, 10), resourceId: 'a' },
];

// `PanResponder.create` hands its config back as `panHandlers`, so the event
// box carries the raw `onPanResponder*` callbacks `useDragGesture` built.
let panResponderSpy: jest.SpyInstance | undefined;
beforeAll(() => {
  panResponderSpy = jest.spyOn(PanResponder, 'create').mockImplementation((config: any) => ({ panHandlers: config }));
});
afterAll(() => panResponderSpy?.mockRestore());

const at = (pageX: number, pageY: number) => ({ nativeEvent: { pageX, pageY, locationX: 0, locationY: 0 } });
const flat = (element: { props: { style?: unknown } }) => StyleSheet.flatten(element.props.style as never) as Record<string, any>;
const column = (id: string) => screen.getByTestId(`schedule-resource-column-${id}`);
const drag = (target: any, dx: number, dy: number, inspect?: () => void) => {
  act(() => target.props.onPanResponderGrant(at(0, 0), {}));
  act(() => target.props.onPanResponderMove(at(dx / 2, dy / 2), {}));
  act(() => target.props.onPanResponderMove(at(dx, dy), {}));
  inspect?.();
  act(() => target.props.onPanResponderRelease(at(dx, dy), {}));
};
/** Three 200px resource columns (four 150px ones with the unassigned column). */
const measure = () =>
  fireEvent(screen.getByTestId('schedule-day-columns'), 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 600, height: 1152 } } });

describe('ResourceDayView', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(d(3, 10, 15));
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    panResponderSpy = jest.spyOn(PanResponder, 'create').mockImplementation((config: any) => ({ panHandlers: config }));
  });

  it('renders a time-grid column per resource for one day', () => {
    render(<ResourceDayView defaultDate={d(3)} events={EVENTS} resources={RESOURCES} locale="en-US" />);
    expect(screen.getByText('Tuesday, March 3, 2026')).toBeTruthy();
    expect(screen.getAllByTestId(/^schedule-resource-column-/)).toHaveLength(3);
    expect(screen.getAllByTestId(/^schedule-resource-header-/)).toHaveLength(3);
    expect(screen.getByLabelText('Room A')).toBe(screen.getByTestId('schedule-resource-header-a'));
    expect(screen.getByLabelText('Room C')).toBe(screen.getByTestId('schedule-resource-header-c'));
    expect(within(column('a')).getByText('Review')).toBeTruthy();
    // An event with two resources is shown under both.
    expect(within(column('a')).getByText('Sync')).toBeTruthy();
    expect(within(column('b')).getByText('Sync')).toBeTruthy();
    expect(within(column('b')).queryByText('Review')).toBeNull();
    expect(screen.queryByText('Other day')).toBeNull();
  });

  it('leaves unassigned events out unless a column is asked for', () => {
    const { rerender } = render(<ResourceDayView defaultDate={d(3)} events={EVENTS} resources={RESOURCES} locale="en-US" />);
    expect(screen.queryByText('Loose')).toBeNull();
    rerender(<ResourceDayView defaultDate={d(3)} events={EVENTS} resources={RESOURCES} locale="en-US" withUnassigned />);
    expect(screen.getAllByTestId(/^schedule-resource-column-/)).toHaveLength(4);
    expect(screen.getByLabelText('Unassigned')).toBe(screen.getByTestId('schedule-resource-header-unassigned'));
    expect(within(column('unassigned')).getByText('Loose')).toBeTruthy();
    rerender(
      <ResourceDayView defaultDate={d(3)} events={EVENTS} resources={RESOURCES} locale="en-US" withUnassigned labels={{ unassigned: 'Nobody' }} />
    );
    expect(screen.getByText('Nobody')).toBeTruthy();
  });

  it('lays overlapping events side by side inside their resource only', () => {
    render(<ResourceDayView defaultDate={d(3)} events={EVENTS} resources={RESOURCES} locale="en-US" />);
    expect(flat(within(column('a')).getByTestId('schedule-event-1'))).toMatchObject({ top: 672, height: 48, start: '0%', width: '50%' });
    expect(flat(within(column('a')).getByTestId('schedule-event-2'))).toMatchObject({ top: 696, start: '50%', width: '50%' });
    expect(flat(within(column('b')).getByTestId('schedule-event-2'))).toMatchObject({ top: 696, height: 72, start: '0%', width: '100%' });
  });

  it('gives every resource its own all-day cell', () => {
    const busy: ScheduleEvent[] = [
      ...EVENTS,
      { id: 6, title: 'Closed', start: d(2), end: d(5), allDay: true, resourceId: 'c' },
      { id: 7, title: 'Audit', start: d(3), end: d(3), allDay: true, resourceId: 'a' },
    ];
    render(<ResourceDayView defaultDate={d(3)} events={busy} resources={RESOURCES} locale="en-US" />);
    const row = within(screen.getByTestId('schedule-all-day-row'));
    const box = (id: number) => flat(row.getByTestId(`schedule-all-day-event-${id}`));
    expect(parseFloat(box(7).start)).toBeCloseTo(0);
    expect(parseFloat(box(7).width)).toBeCloseTo(100 / 3);
    expect(parseFloat(box(4).start)).toBeCloseTo(200 / 3);
    expect(parseFloat(box(6).start)).toBeCloseTo(200 / 3);
    // Two all-day events stack in room C; the row is two lanes tall.
    expect([box(6).top, box(4).top].sort()).toEqual([2, 24]);
    expect(flat(screen.getByTestId('schedule-all-day-row')).height).toBe(46);
  });

  it('reports the resource of a pressed slot', () => {
    const onSlotPress = jest.fn();
    render(
      <ResourceDayView defaultDate={d(3)} resources={RESOURCES} locale="en-US" slotDuration={60} onSlotPress={onSlotPress} withUnassigned />
    );
    fireEvent.press(screen.getByRole('button', { name: 'Create event, Room B, Tuesday, March 3, 2026, 3:00 PM' }));
    expect(onSlotPress).toHaveBeenLastCalledWith({ start: d(3, 15), end: d(3, 16), date: d(3), resourceId: 'b' });
    fireEvent.press(screen.getByRole('button', { name: 'Create event, Unassigned, Tuesday, March 3, 2026, 9:00 AM' }));
    expect(onSlotPress).toHaveBeenLastCalledWith({ start: d(3, 9), end: d(3, 10), date: d(3), resourceId: null });
  });

  it('scrolls the resources sideways beside a fixed gutter', () => {
    const { rerender } = render(<ResourceDayView defaultDate={d(3)} events={EVENTS} resources={RESOURCES} locale="en-US" />);
    const scroller = screen.getByTestId('schedule-day-scroll');
    expect(scroller.props.horizontal).toBe(true);
    expect(StyleSheet.flatten(scroller.props.contentContainerStyle)).toMatchObject({ minWidth: 420, flexGrow: 1 });
    expect(within(scroller).queryByText('9 AM', { includeHiddenElements: true })).toBeNull();
    expect(screen.getByText('9 AM', { includeHiddenElements: true })).toBeTruthy();
    rerender(
      <ResourceDayView defaultDate={d(3)} events={EVENTS} resources={RESOURCES} locale="en-US" resourceColumnMinWidth={200} />
    );
    expect(StyleSheet.flatten(screen.getByTestId('schedule-day-scroll').props.contentContainerStyle).minWidth).toBe(600);
    expect(flat(column('a')).minWidth).toBe(200);
  });

  it('shades closed hours and draws the current time in every column', () => {
    const { rerender } = render(
      <ResourceDayView date={d(3)} resources={RESOURCES} locale="en-US" businessHours={{ start: '09:00', end: '17:00' }} />
    );
    expect(screen.getAllByTestId('schedule-closed-hours')).toHaveLength(6);
    expect(screen.getAllByTestId('schedule-now-indicator')).toHaveLength(3);
    expect(flat(within(column('b')).getByTestId('schedule-now-indicator')).top).toBe(492);
    rerender(<ResourceDayView date={d(4)} resources={RESOURCES} locale="en-US" />);
    expect(screen.queryAllByTestId('schedule-now-indicator')).toHaveLength(0);
  });

  it('pages by day', () => {
    const onDateChange = jest.fn();
    render(<ResourceDayView defaultDate={d(3)} events={EVENTS} resources={RESOURCES} locale="en-US" onDateChange={onDateChange} />);
    fireEvent.press(screen.getByRole('button', { name: 'Next' }));
    expect(onDateChange).toHaveBeenCalledWith(d(4));
    expect(screen.getByText('Wednesday, March 4, 2026')).toBeTruthy();
    expect(within(column('a')).getByText('Other day')).toBeTruthy();
  });

  it('passes the view to renderEvent', () => {
    const renderEvent = jest.fn(() => null);
    render(<ResourceDayView defaultDate={d(3)} events={EVENTS.slice(0, 1)} resources={RESOURCES} locale="en-US" renderEvent={renderEvent} />);
    expect(renderEvent).toHaveBeenCalledWith(EVENTS[0], expect.objectContaining({ view: 'resource-day', timeLabel: '2:00 to 3:00 PM' }));
  });

  describe('drag and drop', () => {
    const setup = (props: Partial<React.ComponentProps<typeof ResourceDayView>> = {}) => {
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
          {...props}
        />
      );
      measure();
      return { onEventDrop, onEventResize };
    };

    it('moves an event to another resource and time', () => {
      const { onEventDrop } = setup();
      drag(screen.getByTestId('schedule-event-1'), 210, 48, () => {
        expect(flat(screen.getByTestId('schedule-event-1')).transform).toEqual([{ translateX: 200 }, { translateY: 48 }]);
      });
      expect(onEventDrop).toHaveBeenCalledTimes(1);
      expect(onEventDrop).toHaveBeenCalledWith({
        event: EVENTS[0],
        start: d(3, 15),
        end: d(3, 16),
        resourceId: 'b',
        previousResourceId: 'a',
      });
    });

    it('keeps the day when only the resource changes, and stops at the last resource', () => {
      const { onEventDrop } = setup();
      drag(screen.getByTestId('schedule-event-1'), 5000, 0);
      expect(onEventDrop).toHaveBeenCalledWith({
        event: EVENTS[0],
        start: d(3, 14),
        end: d(3, 15),
        resourceId: 'c',
        previousResourceId: 'a',
      });
    });

    it('names the same resource when only the time changes', () => {
      const { onEventDrop } = setup();
      drag(screen.getByTestId('schedule-event-1'), 30, -48);
      expect(onEventDrop).toHaveBeenCalledWith({
        event: EVENTS[0],
        start: d(3, 13),
        end: d(3, 14),
        resourceId: 'a',
        previousResourceId: 'a',
      });
    });

    it('reports null for the unassigned column, and the column an event was dragged from', () => {
      const { onEventDrop } = setup({ withUnassigned: true });
      // Four 150px columns: three to the right of room A is the unassigned one.
      drag(screen.getByTestId('schedule-event-1'), 450, 0);
      expect(onEventDrop).toHaveBeenLastCalledWith(expect.objectContaining({ resourceId: null, previousResourceId: 'a' }));
      drag(screen.getByTestId('schedule-event-3'), -300, 0);
      expect(onEventDrop).toHaveBeenLastCalledWith(expect.objectContaining({ event: EVENTS[2], resourceId: 'b', previousResourceId: null }));
      // The copy of a two-resource event in room B was dragged from room B.
      drag(within(column('b')).getByTestId('schedule-event-2'), 150, 0);
      expect(onEventDrop).toHaveBeenLastCalledWith(expect.objectContaining({ event: EVENTS[1], resourceId: 'c', previousResourceId: 'b' }));
    });

    it('does nothing for a drag that ends where it started', () => {
      const { onEventDrop } = setup();
      drag(screen.getByTestId('schedule-event-1'), 40, 5);
      expect(onEventDrop).not.toHaveBeenCalled();
    });

    it('resizes an event and names its resource', () => {
      const { onEventResize, onEventDrop } = setup();
      const handle = within(column('a')).getAllByTestId('schedule-resize-handle', { includeHiddenElements: true })[0];
      drag(handle, 0, 50);
      expect(onEventResize).toHaveBeenCalledWith({
        event: EVENTS[0],
        start: d(3, 14),
        end: d(3, 16),
        resourceId: 'a',
        previousResourceId: 'a',
      });
      expect(onEventDrop).not.toHaveBeenCalled();
    });

    it('leaves events static unless enabled', () => {
      render(<ResourceDayView defaultDate={d(3)} events={EVENTS} resources={RESOURCES} locale="en-US" />);
      expect(screen.getByTestId('schedule-event-1').props.onPanResponderGrant).toBeUndefined();
    });
  });

  it('does not recompute the layout of 400 events on unrelated re-renders or clock ticks', () => {
    const resources: ScheduleResource[] = Array.from({ length: 20 }, (_, index) => ({ id: index, title: `Room ${index}` }));
    const many: ScheduleEvent[] = Array.from({ length: 400 }, (_, index) => ({
      id: index,
      title: `Event ${index}`,
      start: d(3, 6 + (index % 12), (index * 10) % 60),
      end: d(3, 7 + (index % 12), (index * 10) % 60),
      resourceId: index % 20,
    }));
    const layout = jest.spyOn(timeGrid, 'layoutResourceTimeGrid');
    const { rerender } = render(<ResourceDayView date={d(3)} events={many} resources={resources} locale="en-US" />);
    expect(layout).toHaveBeenCalledTimes(1);
    expect(screen.getAllByRole('button', { name: /^Event \d+,/ })).toHaveLength(400);

    rerender(<ResourceDayView date={new Date(d(3))} events={many} resources={resources} locale="en-US" onEventPress={() => {}} testID="x" />);
    act(() => jest.advanceTimersByTime(5 * 60 * 1000));
    expect(layout).toHaveBeenCalledTimes(1);

    rerender(<ResourceDayView date={d(4)} events={many} resources={resources} locale="en-US" />);
    expect(layout).toHaveBeenCalledTimes(2);
    rerender(<ResourceDayView date={d(4)} events={many} resources={[...resources]} locale="en-US" />);
    expect(layout).toHaveBeenCalledTimes(3);
  });
});
