import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { a11yProps, readKey, consumeEvent, isWeb, useDragGesture, webStyle, type WebKeyboardEvent } from '@plocks/ui';

import { columnDayDelta, dragToColumnDelta, dragToMinuteDelta, moveEvent, resizeEvent } from '../../core/drag';
import type { ScheduleLabels } from '../../core/labels';
import type { PositionedSegment, RenderEvent, ResourceId, ScheduleEvent } from '../../core/types';
import { EventChip } from '../shared/EventChip';
import type { EventChangeInfo, ResourceEventChangeInfo } from './types';

/** Events are never drawn shorter than this, so they stay readable and tappable. */
export const MIN_EVENT_HEIGHT = 18;
/** Height from which an event block also shows its time. */
const TIME_LABEL_HEIGHT = 34;
const RESIZE_HANDLE_HEIGHT = 8;

const styles = StyleSheet.create({
  wrapper: { position: 'absolute', paddingEnd: 2, paddingBottom: 1 },
  dragging: { zIndex: 10, opacity: 0.85 },
  handle: { position: 'absolute', start: 0, end: 2, bottom: 0, height: RESIZE_HANDLE_HEIGHT },
});

const percent = (fraction: number) => `${fraction * 100}%` as const;

export interface TimeGridGeometry {
  minTime: number;
  maxTime: number;
  slotDuration: number;
  slotHeight: number;
}

export interface TimeGridEventProps {
  segment: PositionedSegment;
  geometry: TimeGridGeometry;
  days: ReadonlyArray<Date>;
  /** Index of the column the event is in: a day, or a resource in resource mode. */
  dayIndex: number;
  /** Number of columns of the grid. */
  columnCount: number;
  /**
   * Resource mode: the resource of each column (`null` for the unassigned one).
   * A horizontal move then changes the event's resource instead of its day.
   */
  resourceIds?: ReadonlyArray<ResourceId | null>;
  view: 'day' | 'week' | 'resource-day';
  locale: string;
  labels: ScheduleLabels;
  isRTL: boolean;
  renderEvent?: RenderEvent;
  onEventPress?: (event: ScheduleEvent) => void;
  draggable: boolean;
  resizable: boolean;
  /** Width of a day column in px, measured by the grid. */
  columnWidth: React.MutableRefObject<number>;
  onEventDrop?: (info: EventChangeInfo) => void;
  onEventResize?: (info: EventChangeInfo) => void;
  /** Lets the grid raise the column an event is being dragged out of. */
  onDragActiveChange?: (dayIndex: number, active: boolean) => void;
}

const box = (segment: PositionedSegment, { minTime, slotDuration, slotHeight }: TimeGridGeometry) => {
  const top = ((segment.startMinutes - minTime) / slotDuration) * slotHeight;
  const height = Math.max(MIN_EVENT_HEIGHT, ((segment.endMinutes - segment.startMinutes) / slotDuration) * slotHeight);
  return { top, height };
};

/** An event of a time grid that is not interactive beyond being pressed. */
export const StaticTimeGridEvent = React.memo(function StaticTimeGridEvent({
  segment,
  geometry,
  view,
  locale,
  labels,
  renderEvent,
  onEventPress,
}: TimeGridEventProps) {
  const { top, height } = box(segment, geometry);
  return (
    <View
      testID={`schedule-event-${segment.event.id}`}
      style={[styles.wrapper, { top, height, start: percent(segment.left), width: percent(segment.width) }]}
    >
      <EventChip
        event={segment.event}
        variant="block"
        view={view}
        locale={locale}
        labels={labels}
        startsBefore={segment.startsBefore}
        continuesAfter={segment.continuesAfter}
        withTime={height >= TIME_LABEL_HEIGHT}
        renderEvent={renderEvent}
        onPress={onEventPress}
      />
    </View>
  );
});

interface Preview {
  minutes: number;
  columns: number;
  resize: number;
}

const IDLE: Preview = { minutes: 0, columns: 0, resize: 0 };

/**
 * An event that can be dragged to another time / day (or resource, in resource
 * mode) and resized from its bottom edge. Movement snaps to slots and stays inside the shown hours and
 * days. Web keyboard: Alt + arrows move, Alt + Shift + up / down resize.
 */
export const DraggableTimeGridEvent = React.memo(function DraggableTimeGridEvent({
  segment,
  geometry,
  days,
  dayIndex,
  columnCount,
  resourceIds,
  view,
  locale,
  labels,
  isRTL,
  renderEvent,
  onEventPress,
  draggable,
  resizable,
  columnWidth,
  onEventDrop,
  onEventResize,
  onDragActiveChange,
}: TimeGridEventProps) {
  const { event } = segment;
  const { slotDuration, slotHeight, minTime, maxTime } = geometry;
  const [preview, setPreview] = useState<Preview>(IDLE);
  const latest = useRef<Preview>(IDLE);
  const update = (next: Preview) => {
    const current = latest.current;
    if (current.minutes === next.minutes && current.columns === next.columns && current.resize === next.resize) return;
    latest.current = next;
    setPreview(next);
  };
  const reset = () => {
    latest.current = IDLE;
    setPreview(IDLE);
    onDragActiveChange?.(dayIndex, false);
  };
  // An event removed mid-drag must not leave the grid's scrolling off.
  useEffect(() => () => onDragActiveChange?.(dayIndex, false), [onDragActiveChange, dayIndex]);

  // Only the piece holding the event's real start / end can be moved / resized.
  const canMove = draggable && !segment.startsBefore && !segment.continuesAfter;
  const canResize = resizable && !segment.continuesAfter;
  const bounds = { startMinutes: segment.startMinutes, endMinutes: segment.endMinutes, minTime, maxTime };
  /** What the callbacks receive; in resource mode it names the resource of column `toIndex`. */
  const change = (times: { start: Date; end: Date }, toIndex: number = dayIndex): EventChangeInfo => {
    if (!resourceIds) return { event: event.source, ...times };
    const info: ResourceEventChangeInfo = {
      event: event.source,
      ...times,
      resourceId: resourceIds[toIndex] ?? null,
      previousResourceId: resourceIds[dayIndex] ?? null,
    };
    return info;
  };

  const move = useDragGesture({
    enabled: canMove,
    axis: 'both',
    // A tap must still reach the event's own press handler.
    claimOnStart: false,
    activationDistance: 6,
    cursor: 'grab',
    activeCursor: 'grabbing',
    onStart: () => onDragActiveChange?.(dayIndex, true),
    onMove: (point) =>
      update({
        minutes: dragToMinuteDelta(point.dy, slotHeight, slotDuration, bounds),
        columns: dragToColumnDelta(isRTL ? -point.dx : point.dx, columnWidth.current, dayIndex, columnCount),
        resize: 0,
      }),
    onEnd: () => {
      const { minutes, columns } = latest.current;
      reset();
      if (minutes === 0 && columns === 0) return;
      const dayDelta = resourceIds ? 0 : columnDayDelta(days, dayIndex, dayIndex + columns);
      onEventDrop?.(change(moveEvent(event, dayDelta, minutes), dayIndex + columns));
    },
    onCancel: reset,
  });

  const resize = useDragGesture({
    enabled: canResize,
    axis: 'y',
    cursor: 'ns-resize',
    onStart: () => onDragActiveChange?.(dayIndex, true),
    onMove: (point) =>
      update({
        minutes: 0,
        columns: 0,
        resize: dragToMinuteDelta(point.dy, slotHeight, slotDuration, {
          // The end may move up to one slot after the start, and down to the last shown minute.
          startMinutes: segment.endMinutes,
          endMinutes: segment.endMinutes,
          minTime: segment.startMinutes + slotDuration,
          maxTime,
        }),
      }),
    onEnd: () => {
      const delta = latest.current.resize;
      reset();
      if (delta === 0) return;
      onEventResize?.(change(resizeEvent(event, delta, slotDuration)));
    },
    onCancel: reset,
  });

  const handleKeyDown = (keyEvent: WebKeyboardEvent) => {
    const { key, alt, shift, ctrl, meta } = readKey(keyEvent);
    if (!alt || ctrl || meta) return;
    const vertical = key === 'ArrowUp' ? -1 : key === 'ArrowDown' ? 1 : 0;
    const horizontal = key === 'ArrowLeft' ? -1 : key === 'ArrowRight' ? 1 : 0;
    if (shift) {
      if (!canResize || vertical === 0) return;
      consumeEvent(keyEvent);
      const next = resizeEvent(event, vertical * slotDuration, slotDuration);
      if (next.end.getTime() !== event.end.getTime()) onEventResize?.(change(next));
      return;
    }
    if (!canMove) return;
    if (vertical !== 0) {
      consumeEvent(keyEvent);
      onEventDrop?.(change(moveEvent(event, 0, vertical * slotDuration)));
    } else if (horizontal !== 0) {
      consumeEvent(keyEvent);
      const target = dayIndex + (isRTL ? -horizontal : horizontal);
      if (resourceIds) {
        // Resources do not continue past the first and last column.
        if (target >= 0 && target < columnCount) onEventDrop?.(change(moveEvent(event, 0, 0), target));
        return;
      }
      // Past the shown days the event moves a calendar day, so the keyboard can reach other weeks.
      const dayDelta = days[target] ? columnDayDelta(days, dayIndex, target) : target < 0 ? -1 : 1;
      onEventDrop?.(change(moveEvent(event, dayDelta, 0)));
    }
  };

  const { top, height } = box(segment, geometry);
  const resizePx = (preview.resize / slotDuration) * slotHeight;
  const active = move.isDragging || resize.isDragging;
  const translateX = preview.columns * columnWidth.current * (isRTL ? -1 : 1);
  const translateY = (preview.minutes / slotDuration) * slotHeight;

  return (
    <View
      ref={move.ref}
      onLayout={move.onLayout}
      {...move.panHandlers}
      testID={`schedule-event-${event.id}`}
      style={[
        styles.wrapper,
        { top, height: Math.max(MIN_EVENT_HEIGHT, height + resizePx), start: percent(segment.left), width: percent(segment.width) },
        canMove && move.surfaceStyle,
        active && styles.dragging,
        active && { transform: [{ translateX }, { translateY }] },
      ]}
    >
      <EventChip
        event={event}
        variant="block"
        view={view}
        locale={locale}
        labels={labels}
        startsBefore={segment.startsBefore}
        continuesAfter={segment.continuesAfter}
        withTime={height >= TIME_LABEL_HEIGHT}
        renderEvent={renderEvent}
        onPress={onEventPress}
        hint={canMove || canResize ? labels.dragHint : undefined}
        onKeyDown={canMove || canResize ? handleKeyDown : undefined}
      />
      {canResize ? (
        <View
          ref={resize.ref}
          onLayout={resize.onLayout}
          {...resize.panHandlers}
          {...a11yProps({ label: labels.resize(event.title), hidden: true })}
          testID="schedule-resize-handle"
          style={[styles.handle, resize.surfaceStyle, webStyle({ cursor: 'ns-resize' })]}
        />
      ) : null}
    </View>
  );
});
