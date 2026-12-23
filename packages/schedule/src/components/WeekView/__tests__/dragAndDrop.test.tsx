import React from 'react';
import { PanResponder, StyleSheet } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import type { ScheduleEvent } from '../../../core/types';
import { WeekView } from '../WeekView';

const d = (day: number, hours = 0, minutes = 0) => new Date(2026, 2, day, hours, minutes);
const EVENTS: ScheduleEvent[] = [
  { id: 1, title: 'Review', start: d(3, 14), end: d(3, 15) },
  { id: 2, title: 'Night shift', start: d(4, 22), end: d(5, 2) },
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

/** Drag `target` from the origin by (dx, dy), in steps like a real pointer. */
const drag = (target: any, dx: number, dy: number, inspect?: () => void) => {
  act(() => target.props.onPanResponderGrant(at(0, 0), {}));
  act(() => target.props.onPanResponderMove(at(dx / 2, dy / 2), {}));
  act(() => target.props.onPanResponderMove(at(dx, dy), {}));
  inspect?.();
  act(() => target.props.onPanResponderRelease(at(dx, dy), {}));
};

const setup = (props: Partial<React.ComponentProps<typeof WeekView>> = {}) => {
  const onEventDrop = jest.fn();
  const onEventResize = jest.fn();
  render(
    <WeekView
      defaultDate={d(3)}
      events={EVENTS}
      locale="en-US"
      withEventsDragAndDrop
      withEventResize
      onEventDrop={onEventDrop}
      onEventResize={onEventResize}
      {...props}
    />
  );
  // Seven 100px day columns.
  fireEvent(screen.getByTestId('schedule-day-columns'), 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 700, height: 1152 } } });
  return { onEventDrop, onEventResize };
};

describe('WeekView drag and drop', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(d(3, 10, 15));
  });
  afterEach(() => jest.useRealTimers());

  it('moves an event to another time, snapped to the slot', () => {
    const { onEventDrop } = setup();
    // 24px per 30-minute slot: 55px rounds to two slots.
    drag(screen.getByTestId('schedule-event-1'), 0, 55, () => {
      expect(flat(screen.getByTestId('schedule-event-1')).transform).toEqual([{ translateX: 0 }, { translateY: 48 }]);
    });
    expect(onEventDrop).toHaveBeenCalledTimes(1);
    expect(onEventDrop).toHaveBeenCalledWith({ event: EVENTS[0], start: d(3, 15), end: d(3, 16) });
    // The preview is gone: the component waits for new `events`.
    expect(flat(screen.getByTestId('schedule-event-1')).transform).toBeUndefined();
  });

  it('moves an event to another day', () => {
    const { onEventDrop } = setup();
    drag(screen.getByTestId('schedule-event-1'), 210, -24);
    expect(onEventDrop).toHaveBeenCalledWith({ event: EVENTS[0], start: d(5, 13, 30), end: d(5, 14, 30) });
  });

  it('keeps the event inside the shown days and hours', () => {
    const { onEventDrop } = setup({ minTime: '08:00', maxTime: '18:00' });
    drag(screen.getByTestId('schedule-event-1'), -5000, 5000);
    // Tuesday is the third column: two columns left at most; 18:00 is the latest end.
    expect(onEventDrop).toHaveBeenCalledWith({ event: EVENTS[0], start: d(1, 17), end: d(1, 18) });
  });

  it('does nothing for a drag that ends where it started', () => {
    const { onEventDrop } = setup();
    drag(screen.getByTestId('schedule-event-1'), 20, 5);
    expect(onEventDrop).not.toHaveBeenCalled();
  });

  it('counts hidden weekend days when moving across them', () => {
    // Wed Thu Fri | Mon Tue: five 140px columns.
    const events = [{ id: 9, title: 'Sync', start: d(6, 9), end: d(6, 10) }];
    const onEventDrop = jest.fn();
    render(
      <WeekView
        defaultDate={d(6)}
        events={events}
        locale="en-US"
        withWeekendDays={false}
        firstDayOfWeek={3}
        withEventsDragAndDrop
        onEventDrop={onEventDrop}
      />
    );
    fireEvent(screen.getByTestId('schedule-day-columns'), 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 700, height: 1152 } } });
    drag(screen.getByTestId('schedule-event-9'), 140, 0);
    // Friday March 6 → Monday March 9.
    expect(onEventDrop).toHaveBeenCalledWith({ event: events[0], start: d(9, 9), end: d(9, 10) });
  });

  it('resizes an event from its bottom edge', () => {
    const { onEventResize, onEventDrop } = setup();
    const [handle] = screen.getAllByTestId('schedule-resize-handle', { includeHiddenElements: true });
    drag(handle, 0, 50, () => {
      // 48px tall, plus two slots.
      expect(flat(screen.getByTestId('schedule-event-1')).height).toBe(96);
    });
    expect(onEventResize).toHaveBeenCalledWith({ event: EVENTS[0], start: d(3, 14), end: d(3, 16) });
    expect(onEventDrop).not.toHaveBeenCalled();
  });

  it('holds the grid still while an event is dragged, and lets go after', () => {
    setup();
    const scrolls = () => screen.getByTestId('schedule-time-scroll').props.scrollEnabled;
    const [handle] = screen.getAllByTestId('schedule-resize-handle', { includeHiddenElements: true });
    for (const target of [screen.getByTestId('schedule-event-1'), handle]) {
      expect(scrolls()).toBe(true);
      drag(target, 0, 50, () => expect(scrolls()).toBe(false));
      expect(scrolls()).toBe(true);
    }
  });

  it('the event does not ask for the drag its resize handle is in', () => {
    setup();
    const [handle] = screen.getAllByTestId('schedule-resize-handle', { includeHiddenElements: true });
    const asks = () => screen.getByTestId('schedule-event-1').props.onMoveShouldSetPanResponder(at(0, 50), { dx: 0, dy: 50 });
    drag(handle, 0, 50, () => expect(asks()).toBe(false));
    expect(asks()).toBe(true);
  });

  it('never resizes below one slot', () => {
    const { onEventResize } = setup();
    const [handle] = screen.getAllByTestId('schedule-resize-handle', { includeHiddenElements: true });
    drag(handle, 0, -500);
    expect(onEventResize).toHaveBeenCalledWith({ event: EVENTS[0], start: d(3, 14), end: d(3, 14, 30) });
  });

  it('only resizes the piece that holds the event end, and does not move split events', () => {
    const { onEventDrop } = setup();
    // One handle for Review, one for the second half of the night shift.
    expect(screen.getAllByTestId('schedule-resize-handle', { includeHiddenElements: true })).toHaveLength(2);
    const [firstHalf] = screen.getAllByTestId('schedule-event-2');
    // The gesture is disabled on a split piece: its move handler never claims the touch.
    expect(firstHalf.props.onMoveShouldSetPanResponder?.(at(0, 40), { dx: 0, dy: 40 })).toBeFalsy();
    expect(onEventDrop).not.toHaveBeenCalled();
  });

  it('leaves events static unless enabled', () => {
    render(<WeekView defaultDate={d(3)} events={EVENTS} locale="en-US" testID="static" />);
    expect(screen.getByTestId('schedule-event-1').props.onPanResponderGrant).toBeUndefined();
    expect(screen.queryAllByTestId('schedule-resize-handle', { includeHiddenElements: true })).toHaveLength(0);
  });
});
