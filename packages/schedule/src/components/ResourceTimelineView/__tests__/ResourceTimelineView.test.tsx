import React from 'react';
import { PanResponder, StyleSheet, Text } from 'react-native';
import { act, fireEvent, render, screen, within } from '@testing-library/react-native';

import * as timeline from '../../../core/timeline';
import type { ScheduleEvent, ScheduleResource } from '../../../core/types';
import { ResourceTimelineView } from '../ResourceTimelineView';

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
  { id: 5, title: 'Overnight', start: d(2, 22), end: d(3, 2), resourceId: 'c' },
  { id: 6, title: 'Other day', start: d(5, 9), end: d(5, 10), resourceId: 'b' },
];

// `PanResponder.create` hands its config back as `panHandlers`, so the bar
// carries the raw `onPanResponder*` callbacks `useDragGesture` built.
const mockPan = () => jest.spyOn(PanResponder, 'create').mockImplementation((config: any) => ({ panHandlers: config }));
let panResponderSpy: jest.SpyInstance | undefined;
beforeAll(() => {
  panResponderSpy = mockPan();
});
afterAll(() => panResponderSpy?.mockRestore());

const at = (pageX: number, pageY: number) => ({ nativeEvent: { pageX, pageY, locationX: 0, locationY: 0 } });
const flat = (element: { props: { style?: unknown } }) => StyleSheet.flatten(element.props.style as never) as Record<string, any>;
const row = (id: string | number) => screen.getByTestId(`schedule-resource-row-${id}`);
const name = (id: string | number) => screen.getByTestId(`schedule-resource-name-${id}`);
const drag = (target: any, dx: number, dy: number, inspect?: () => void) => {
  act(() => target.props.onPanResponderGrant(at(0, 0), {}));
  act(() => target.props.onPanResponderMove(at(dx / 2, dy / 2), {}));
  act(() => target.props.onPanResponderMove(at(dx, dy), {}));
  inspect?.();
  act(() => target.props.onPanResponderRelease(at(dx, dy), {}));
};
const layoutOf = (testID: string, width: number, height: number) =>
  fireEvent(screen.getByTestId(testID), 'layout', { nativeEvent: { layout: { x: 0, y: 0, width, height } } });
const scrollTo = (y: number) =>
  fireEvent.scroll(screen.getByTestId('schedule-timeline-scroll'), { nativeEvent: { contentOffset: { x: 0, y } } });

describe('ResourceTimelineView', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(d(3, 10, 15));
  });
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
    panResponderSpy = mockPan();
  });

  it('renders a row per resource with its events as bars', () => {
    render(<ResourceTimelineView defaultDate={d(3)} events={EVENTS} resources={RESOURCES} locale="en-US" />);
    expect(screen.getByText('Tuesday, March 3, 2026')).toBeTruthy();
    expect(screen.getAllByTestId(/^schedule-resource-row-/)).toHaveLength(3);
    expect(within(name('a')).getByText('Room A')).toBeTruthy();
    expect(screen.getAllByLabelText('Room C')).toContain(name('c'));
    expect(within(row('a')).getByRole('button', { name: 'Review, Tuesday, March 3, 2:00 to 3:00 PM' })).toBeTruthy();
    // An event with two resources is shown in both rows.
    expect(within(row('a')).getByText('Sync')).toBeTruthy();
    expect(within(row('b')).getByText('Sync')).toBeTruthy();
    expect(within(row('c')).getByText('Offsite')).toBeTruthy();
    expect(screen.queryByText('Other day')).toBeNull();
  });

  it('positions bars on the axis and stacks the ones that overlap', () => {
    render(<ResourceTimelineView defaultDate={d(3)} events={EVENTS} resources={RESOURCES} locale="en-US" />);
    // 64px per hour.
    expect(flat(within(row('a')).getByTestId('schedule-event-1'))).toMatchObject({ start: 896, width: 64, top: 6 });
    expect(flat(within(row('a')).getByTestId('schedule-event-2'))).toMatchObject({ start: 928, width: 96, top: 28 });
    expect(flat(within(row('b')).getByTestId('schedule-event-2'))).toMatchObject({ start: 928, width: 96, top: 6 });
    // The all-day event covers the day; the overnight one is cut at midnight and stacks under it.
    expect(flat(within(row('c')).getByTestId('schedule-event-4'))).toMatchObject({ start: 0, width: 1536, top: 6 });
    expect(flat(within(row('c')).getByTestId('schedule-event-5'))).toMatchObject({ start: 0, width: 128, top: 28 });
    // Rows grow with their lanes; the names follow.
    expect(flat(row('a'))).toMatchObject({ top: 0, height: 54 });
    expect(flat(row('b'))).toMatchObject({ top: 54, height: 44 });
    expect(flat(row('c'))).toMatchObject({ top: 98, height: 54 });
    expect(flat(name('b'))).toMatchObject({ top: 54, height: 44 });
    expect(flat(screen.getByTestId('schedule-timeline-rows'))).toMatchObject({ width: 1536, height: 152 });
  });

  it('leaves unassigned events out unless a row is asked for', () => {
    const { rerender } = render(<ResourceTimelineView defaultDate={d(3)} events={EVENTS} resources={RESOURCES} locale="en-US" />);
    expect(screen.queryByText('Loose')).toBeNull();
    rerender(<ResourceTimelineView defaultDate={d(3)} events={EVENTS} resources={RESOURCES} locale="en-US" withUnassigned />);
    expect(within(name('unassigned')).getByText('Unassigned')).toBeTruthy();
    expect(within(row('unassigned')).getByText('Loose')).toBeTruthy();
  });

  it('shows a week on one axis', () => {
    render(<ResourceTimelineView defaultDate={d(3)} events={EVENTS} resources={RESOURCES} locale="en-US" range="week" />);
    expect(screen.getByText('Mar 1 – Mar 7, 2026')).toBeTruthy();
    expect(flat(screen.getByTestId('schedule-timeline-rows')).width).toBe(7 * 1536);
    expect(screen.getByText('Tue 3', { includeHiddenElements: true })).toBeTruthy();
    // Tuesday is the third day.
    expect(flat(within(row('a')).getByTestId('schedule-event-1')).start).toBe(2 * 1536 + 896);
    expect(flat(within(row('b')).getByTestId('schedule-event-6')).start).toBe(4 * 1536 + 576);
    // The overnight event is whole now.
    expect(flat(within(row('c')).getByTestId('schedule-event-5'))).toMatchObject({ start: 1536 + 22 * 64, width: 4 * 64 });
  });

  it('lays hidden hours and hidden weekend days end to end', () => {
    render(
      <ResourceTimelineView
        defaultDate={d(3)}
        events={EVENTS}
        resources={RESOURCES}
        locale="en-US"
        range="week"
        withWeekendDays={false}
        minTime="08:00"
        maxTime="18:00"
        slotDuration={30}
        slotWidth={40}
      />
    );
    expect(screen.getByText('Mar 2 – Mar 6, 2026')).toBeTruthy();
    // Five days of twenty 40px slots.
    expect(flat(screen.getByTestId('schedule-timeline-rows')).width).toBe(4000);
    expect(flat(within(row('a')).getByTestId('schedule-event-1'))).toMatchObject({ start: 800 + 480, width: 80 });
    // Entirely outside the shown hours.
    expect(within(row('c')).queryByTestId('schedule-event-5')).toBeNull();
  });

  it('labels the axis with slot times', () => {
    render(<ResourceTimelineView defaultDate={d(3)} resources={RESOURCES} locale="en-US" minTime="08:00" maxTime="12:00" slotDuration={30} />);
    const axis = within(screen.getByTestId('schedule-timeline-axis', { includeHiddenElements: true }));
    expect(axis.getByText('8 AM', { includeHiddenElements: true })).toBeTruthy();
    expect(axis.getByText('11 AM', { includeHiddenElements: true })).toBeTruthy();
    expect(axis.queryByText('8:30 AM', { includeHiddenElements: true })).toBeNull();
    expect(axis.queryByText('12 PM', { includeHiddenElements: true })).toBeNull();
  });

  it('reports the resource and times of a pressed slot', () => {
    const onSlotPress = jest.fn();
    const { rerender } = render(
      <ResourceTimelineView defaultDate={d(3)} resources={RESOURCES} locale="en-US" onSlotPress={onSlotPress} withUnassigned />
    );
    expect(screen.getAllByRole('button', { name: /^Create event/ })).toHaveLength(4 * 24);
    fireEvent.press(screen.getByRole('button', { name: 'Create event, Room B, Tuesday, March 3, 2026, 3:00 PM' }));
    expect(onSlotPress).toHaveBeenLastCalledWith({ start: d(3, 15), end: d(3, 16), date: d(3), resourceId: 'b' });
    fireEvent.press(screen.getByRole('button', { name: 'Create event, Unassigned, Tuesday, March 3, 2026, 11:00 PM' }));
    expect(onSlotPress).toHaveBeenLastCalledWith({ start: d(3, 23), end: d(4), date: d(3), resourceId: null });
    rerender(<ResourceTimelineView defaultDate={d(3)} resources={RESOURCES} locale="en-US" />);
    expect(screen.queryAllByRole('button', { name: /^Create event/ })).toHaveLength(0);
  });

  it('shades closed hours once, behind every row', () => {
    render(
      <ResourceTimelineView date={d(3)} resources={RESOURCES} locale="en-US" businessHours={{ start: '09:00', end: '17:30' }} />
    );
    const closed = screen.getAllByTestId('schedule-closed-hours', { includeHiddenElements: true }).map(flat);
    expect(closed).toHaveLength(2);
    expect(closed[0]).toMatchObject({ start: 0, width: 576 });
    expect(closed[1]).toMatchObject({ start: 1120, width: 416 });
  });

  it('draws the current time when today is on the axis', () => {
    const { unmount } = render(<ResourceTimelineView date={d(3)} resources={RESOURCES} locale="en-US" />);
    expect(flat(screen.getByTestId('schedule-now-indicator')).start).toBe(656);
    expect(screen.getByLabelText('Current time, 10:15 AM')).toBeTruthy();
    unmount();
    const other = render(<ResourceTimelineView date={d(4)} resources={RESOURCES} locale="en-US" />);
    expect(screen.queryByTestId('schedule-now-indicator')).toBeNull();
    other.unmount();
    render(<ResourceTimelineView date={d(3)} resources={RESOURCES} locale="en-US" withCurrentTimeIndicator={false} />);
    expect(screen.queryByTestId('schedule-now-indicator')).toBeNull();
  });

  it('opens scrolled to an hour before now, or to the start of business hours', () => {
    const { unmount } = render(<ResourceTimelineView date={d(3)} resources={RESOURCES} locale="en-US" />);
    expect(screen.getByTestId('schedule-timeline-body').props.contentOffset).toEqual({ x: 592, y: 0 });
    unmount();
    const other = render(
      <ResourceTimelineView date={d(4)} resources={RESOURCES} locale="en-US" businessHours={{ start: '09:00', end: '17:00' }} />
    );
    expect(screen.getByTestId('schedule-timeline-body').props.contentOffset).toEqual({ x: 544, y: 0 });
    other.unmount();
    render(<ResourceTimelineView date={d(4)} resources={RESOURCES} locale="en-US" initialScrollTime="06:00" />);
    expect(screen.getByTestId('schedule-timeline-body').props.contentOffset).toEqual({ x: 384, y: 0 });
  });

  it('widens the slots to fill a view wider than the axis', () => {
    render(<ResourceTimelineView defaultDate={d(3)} events={EVENTS} resources={RESOURCES} locale="en-US" />);
    layoutOf('schedule-timeline-body', 3072, 400);
    expect(flat(screen.getByTestId('schedule-timeline-rows')).width).toBe(3072);
    expect(flat(within(row('a')).getByTestId('schedule-event-1'))).toMatchObject({ start: 1792, width: 128 });
    // A narrower view keeps the slot width and scrolls.
    layoutOf('schedule-timeline-body', 600, 400);
    expect(flat(screen.getByTestId('schedule-timeline-rows')).width).toBe(1536);
  });

  it('renders only the rows around the viewport', () => {
    const resources: ScheduleResource[] = Array.from({ length: 150 }, (_, index) => ({ id: index, title: `Resource ${index}` }));
    const events: ScheduleEvent[] = resources.map((resource, index) => ({
      id: index,
      title: `Event ${index}`,
      start: d(3, 9),
      end: d(3, 10),
      resourceId: resource.id,
    }));
    render(<ResourceTimelineView defaultDate={d(3)} events={events} resources={resources} locale="en-US" />);
    const rendered = () => screen.getAllByTestId(/^schedule-resource-row-/).map((node) => Number(node.props.testID.split('-').pop()));
    // The whole list keeps its height: 150 rows of 44px.
    expect(flat(screen.getByTestId('schedule-timeline-rows')).height).toBe(6600);
    // Unmeasured, a 720px viewport is assumed.
    expect(rendered().length).toBeLessThan(30);
    expect(rendered()[0]).toBe(0);

    layoutOf('schedule-timeline-scroll', 800, 300);
    // 300px viewport + one scroll step + 240px overscan.
    expect(rendered()).toEqual(Array.from({ length: 14 }, (_, index) => index));
    expect(screen.getAllByTestId(/^schedule-resource-name-/)).toHaveLength(14);
    expect(screen.queryByText('Event 100')).toBeNull();

    scrollTo(4400);
    expect(rendered()[0]).toBe(93);
    expect(rendered()[rendered().length - 1]).toBe(112);
    expect(screen.getByText('Event 100')).toBeTruthy();
    expect(screen.queryByText('Event 0')).toBeNull();
    expect(flat(row(100)).top).toBe(4400);
    expect(flat(name(100)).top).toBe(4400);

    // A scroll inside the same step does not change the window.
    scrollTo(4410);
    expect(rendered()[0]).toBe(93);
    scrollTo(0);
    expect(rendered()[0]).toBe(0);
  });

  it('pages by day, or by week for a week range', () => {
    const onDateChange = jest.fn();
    const { unmount } = render(
      <ResourceTimelineView defaultDate={d(3)} events={EVENTS} resources={RESOURCES} locale="en-US" onDateChange={onDateChange} />
    );
    fireEvent.press(screen.getByRole('button', { name: 'Next' }));
    expect(onDateChange).toHaveBeenLastCalledWith(d(4));
    expect(screen.getByText('Wednesday, March 4, 2026')).toBeTruthy();
    unmount();
    render(
      <ResourceTimelineView
        defaultDate={d(3)}
        resources={RESOURCES}
        locale="en-US"
        range="week"
        onDateChange={onDateChange}
        minDate={d(1)}
      />
    );
    expect(screen.getByRole('button', { name: 'Previous', disabled: true })).toBeTruthy();
    fireEvent.press(screen.getByRole('button', { name: 'Next' }));
    expect(onDateChange).toHaveBeenLastCalledWith(d(10));
    expect(screen.getByText('Mar 8 – Mar 14, 2026')).toBeTruthy();
  });

  it('takes custom resource and event content', () => {
    const renderEvent = jest.fn((event: ScheduleEvent) => <Text>{`* ${event.title}`}</Text>);
    render(
      <ResourceTimelineView
        defaultDate={d(3)}
        events={EVENTS.slice(0, 1)}
        resources={RESOURCES}
        locale="en-US"
        withUnassigned
        renderEvent={renderEvent}
        renderResource={(resource) => <Text>{resource ? `#${resource.id}` : 'none'}</Text>}
      />
    );
    expect(within(name('a')).getByText('#a')).toBeTruthy();
    expect(within(name('unassigned')).getByText('none')).toBeTruthy();
    expect(screen.getByText('* Review')).toBeTruthy();
    expect(renderEvent).toHaveBeenCalledWith(EVENTS[0], expect.objectContaining({ view: 'resource-timeline', timeLabel: '2:00 to 3:00 PM' }));
  });

  describe('drag and drop', () => {
    const setup = (props: Partial<React.ComponentProps<typeof ResourceTimelineView>> = {}) => {
      const onEventDrop = jest.fn();
      const onEventResize = jest.fn();
      render(
        <ResourceTimelineView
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
      return { onEventDrop, onEventResize };
    };

    it('moves an event along the axis, snapped to the slot', () => {
      const { onEventDrop } = setup();
      drag(screen.getByTestId('schedule-event-1'), 100, 0, () => {
        expect(flat(screen.getByTestId('schedule-event-1')).transform).toEqual([{ translateX: 128 }, { translateY: 0 }]);
      });
      expect(onEventDrop).toHaveBeenCalledTimes(1);
      expect(onEventDrop).toHaveBeenCalledWith({
        event: EVENTS[0],
        start: d(3, 16),
        end: d(3, 17),
        resourceId: 'a',
        previousResourceId: 'a',
      });
      // The preview is gone: the component waits for new `events`.
      expect(flat(screen.getByTestId('schedule-event-1')).transform).toBeUndefined();
    });

    it('moves an event to another resource', () => {
      const { onEventDrop } = setup();
      // Room A is 54px tall: 60px down lands in room B.
      drag(screen.getByTestId('schedule-event-1'), -64, 60, () => {
        expect(flat(screen.getByTestId('schedule-event-1')).transform).toEqual([{ translateX: -64 }, { translateY: 54 }]);
      });
      expect(onEventDrop).toHaveBeenCalledWith({
        event: EVENTS[0],
        start: d(3, 13),
        end: d(3, 14),
        resourceId: 'b',
        previousResourceId: 'a',
      });
    });

    it('keeps the times when only the resource changes', () => {
      const { onEventDrop } = setup({ withUnassigned: true });
      drag(screen.getByTestId('schedule-event-1'), 10, 5000);
      // Clamped to the last row: the unassigned one.
      expect(onEventDrop).toHaveBeenLastCalledWith({
        event: EVENTS[0],
        start: d(3, 14),
        end: d(3, 15),
        resourceId: null,
        previousResourceId: 'a',
      });
      drag(screen.getByTestId('schedule-event-3'), 0, -5000);
      expect(onEventDrop).toHaveBeenLastCalledWith(expect.objectContaining({ event: EVENTS[2], resourceId: 'a', previousResourceId: null }));
    });

    it('keeps the event on the axis', () => {
      const { onEventDrop } = setup();
      drag(screen.getByTestId('schedule-event-1'), -50000, 0);
      expect(onEventDrop).toHaveBeenLastCalledWith(expect.objectContaining({ start: d(3, 0), end: d(3, 1) }));
      drag(screen.getByTestId('schedule-event-1'), 50000, 0);
      expect(onEventDrop).toHaveBeenLastCalledWith(expect.objectContaining({ start: d(3, 23), end: d(4) }));
    });

    it('does nothing for a drag that ends where it started', () => {
      const { onEventDrop } = setup();
      drag(screen.getByTestId('schedule-event-1'), 20, 8);
      expect(onEventDrop).not.toHaveBeenCalled();
    });

    it('moves an all-day event by whole days and reports an inclusive end', () => {
      const { onEventDrop } = setup({ range: 'week' });
      drag(screen.getByTestId('schedule-event-4'), 1536 * 2 + 100, -60);
      expect(onEventDrop).toHaveBeenCalledWith({
        event: EVENTS[3],
        start: d(5),
        end: d(5),
        resourceId: 'b',
        previousResourceId: 'c',
      });
    });

    it('resizes a timed event from its end edge', () => {
      const { onEventResize, onEventDrop } = setup();
      const handle = within(screen.getByTestId('schedule-event-1')).getByTestId('schedule-resize-handle', { includeHiddenElements: true });
      drag(handle, 70, 0, () => {
        expect(flat(screen.getByTestId('schedule-event-1')).width).toBe(128);
      });
      expect(onEventResize).toHaveBeenCalledWith({
        event: EVENTS[0],
        start: d(3, 14),
        end: d(3, 16),
        resourceId: 'a',
        previousResourceId: 'a',
      });
      drag(handle, -5000, 0);
      // Never shorter than one slot.
      expect(onEventResize).toHaveBeenCalledTimes(1);
      expect(onEventDrop).not.toHaveBeenCalled();
    });

    it('does not move a bar that is cut by the axis, nor resize an all-day one', () => {
      setup();
      const overnight = screen.getByTestId('schedule-event-5');
      // The gesture is disabled on a cut bar: its move handler never claims the touch.
      expect(overnight.props.onMoveShouldSetPanResponder?.(at(40, 0), { dx: 40, dy: 0 })).toBeFalsy();
      // Its real end is shown, so it can still be resized; the all-day event cannot.
      expect(within(overnight).getAllByTestId('schedule-resize-handle', { includeHiddenElements: true })).toHaveLength(1);
      expect(
        within(screen.getByTestId('schedule-event-4')).queryAllByTestId('schedule-resize-handle', { includeHiddenElements: true })
      ).toHaveLength(0);
    });

    it('leaves events static unless enabled', () => {
      render(<ResourceTimelineView defaultDate={d(3)} events={EVENTS} resources={RESOURCES} locale="en-US" />);
      expect(screen.getByTestId('schedule-event-1').props.onPanResponderGrant).toBeUndefined();
      expect(screen.queryAllByTestId('schedule-resize-handle', { includeHiddenElements: true })).toHaveLength(0);
    });
  });

  it('does not recompute the layout of 3000 events on scroll, clock ticks or unrelated re-renders', () => {
    const resources: ScheduleResource[] = Array.from({ length: 120 }, (_, index) => ({ id: index, title: `Resource ${index}` }));
    const many: ScheduleEvent[] = Array.from({ length: 3000 }, (_, index) => ({
      id: index,
      title: `Event ${index}`,
      start: d(3, index % 23, (index * 7) % 60),
      end: d(3, (index % 23) + 1, (index * 7) % 60),
      resourceId: index % 120,
    }));
    const layout = jest.spyOn(timeline, 'layoutTimeline');
    const { rerender } = render(<ResourceTimelineView date={d(3)} events={many} resources={resources} locale="en-US" />);
    expect(layout).toHaveBeenCalledTimes(1);
    // 25 events per resource; only the rows in the window are rendered.
    expect(screen.getAllByRole('button', { name: /^Event \d+,/ }).length).toBeLessThan(25 * 30);

    rerender(<ResourceTimelineView date={new Date(d(3))} events={many} resources={resources} locale="en-US" onEventPress={() => {}} testID="x" />);
    scrollTo(2000);
    act(() => jest.advanceTimersByTime(5 * 60 * 1000));
    expect(layout).toHaveBeenCalledTimes(1);

    rerender(<ResourceTimelineView date={d(4)} events={many} resources={resources} locale="en-US" />);
    expect(layout).toHaveBeenCalledTimes(2);
    rerender(<ResourceTimelineView date={d(4)} events={[...many]} resources={resources} locale="en-US" />);
    expect(layout).toHaveBeenCalledTimes(3);
  });
});
