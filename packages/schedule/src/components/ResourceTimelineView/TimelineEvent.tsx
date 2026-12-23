import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { a11yProps, consumeEvent, readKey, isWeb, useDragGesture, webStyle, type WebKeyboardEvent } from '@plocks/ui';

import { resizeEvent } from '../../core/drag';
import type { ScheduleLabels } from '../../core/labels';
import {
  axisToOffset,
  dragToAxisDelta,
  dragToResizeDelta,
  moveTimelineEvent,
  resizeTimelineEvent,
  rowIndexAt,
  shiftTimelineEvent,
  type TimelineAxis,
  type TimelineSegment,
} from '../../core/timeline';
import type { RenderEvent, ResourceId, ScheduleEvent } from '../../core/types';
import { EVENT_BAR_GAP, EVENT_BAR_HEIGHT, EventChip } from '../shared/EventChip';
import type { ResourceEventChangeInfo } from '../TimeGrid/types';

/** Height of a lane of bars in a timeline row. */
export const TIMELINE_LANE_HEIGHT = EVENT_BAR_HEIGHT + EVENT_BAR_GAP;
/** Room above the first and below the last lane of a row. */
export const TIMELINE_ROW_PADDING = 6;
/** Rows are at least this tall, so an empty row is still a comfortable target. */
export const TIMELINE_MIN_ROW_HEIGHT = 44;
/** Bars are never drawn narrower than this. */
export const TIMELINE_MIN_BAR_WIDTH = 24;
const RESIZE_HANDLE_WIDTH = 8;

/** Height of a timeline row holding `laneCount` lanes of bars. */
export const getTimelineRowHeight = (laneCount: number): number =>
  Math.max(TIMELINE_MIN_ROW_HEIGHT, Math.max(1, laneCount) * TIMELINE_LANE_HEIGHT - EVENT_BAR_GAP + 2 * TIMELINE_ROW_PADDING);

const styles = StyleSheet.create({
  wrapper: { position: 'absolute', height: EVENT_BAR_HEIGHT, paddingEnd: 1 },
  dragging: { zIndex: 10, opacity: 0.85 },
  handle: { position: 'absolute', end: 0, top: 0, bottom: 0, width: RESIZE_HANDLE_WIDTH },
});

export interface TimelineEventProps {
  segment: TimelineSegment;
  axis: TimelineAxis;
  rowIndex: number;
  /** The resource of each row (`null` for the unassigned one). */
  resourceIds: ReadonlyArray<ResourceId | null>;
  /** Top offset of every row (and the total height last), kept current by the view. */
  rowOffsets: React.MutableRefObject<number[]>;
  locale: string;
  labels: ScheduleLabels;
  isRTL: boolean;
  renderEvent?: RenderEvent;
  onEventPress?: (event: ScheduleEvent) => void;
  draggable: boolean;
  resizable: boolean;
  onEventDrop?: (info: ResourceEventChangeInfo) => void;
  onEventResize?: (info: ResourceEventChangeInfo) => void;
  /** Lets the view raise the row an event is being dragged out of. */
  onDragActiveChange?: (rowIndex: number, active: boolean) => void;
  /** Registers the focusable node of the event under `row:id`. */
  registerEvent?: (key: string, node: View | null) => void;
  /** Asks the view to focus the event `row:id` once it is rendered there. */
  requestFocus?: (key: string) => void;
}

const box = (segment: TimelineSegment, axis: TimelineAxis) => ({
  start: axisToOffset(segment.start, axis),
  width: Math.max(TIMELINE_MIN_BAR_WIDTH, axisToOffset(segment.end - segment.start, axis)),
  top: TIMELINE_ROW_PADDING + segment.lane * TIMELINE_LANE_HEIGHT,
});

/** A bar of the timeline that is not interactive beyond being pressed. */
export const StaticTimelineEvent = React.memo(function StaticTimelineEvent({
  segment,
  axis,
  locale,
  labels,
  renderEvent,
  onEventPress,
}: TimelineEventProps) {
  return (
    <View testID={`schedule-event-${segment.event.id}`} style={[styles.wrapper, box(segment, axis)]}>
      <EventChip
        event={segment.event}
        variant="bar"
        view="resource-timeline"
        locale={locale}
        labels={labels}
        startsBefore={segment.startsBefore}
        continuesAfter={segment.continuesAfter}
        renderEvent={renderEvent}
        onPress={onEventPress}
      />
    </View>
  );
});

interface Preview {
  /** Axis minutes the bar is moved by. */
  minutes: number;
  /** Rows the bar is moved by. */
  rows: number;
  /** Axis minutes its end is moved by. */
  resize: number;
}

const IDLE: Preview = { minutes: 0, rows: 0, resize: 0 };

/**
 * A bar that can be dragged along the axis (another time) and across rows
 * (another resource), and resized from its end edge. Movement snaps to slots —
 * whole days for an all-day event — and stays on the axis. Web keyboard:
 * Alt + left / right move in time, Alt + up / down move to the neighbouring
 * resource, Alt + Shift + left / right resize.
 */
export const DraggableTimelineEvent = React.memo(function DraggableTimelineEvent({
  segment,
  axis,
  rowIndex,
  resourceIds,
  rowOffsets,
  locale,
  labels,
  isRTL,
  renderEvent,
  onEventPress,
  draggable,
  resizable,
  onEventDrop,
  onEventResize,
  onDragActiveChange,
  registerEvent,
  requestFocus,
}: TimelineEventProps) {
  const { event } = segment;
  const rowCount = resourceIds.length;
  const [preview, setPreview] = useState<Preview>(IDLE);
  const latest = useRef<Preview>(IDLE);
  const update = (next: Preview) => {
    const current = latest.current;
    if (current.minutes === next.minutes && current.rows === next.rows && current.resize === next.resize) return;
    latest.current = next;
    setPreview(next);
  };
  const reset = () => {
    latest.current = IDLE;
    setPreview(IDLE);
    onDragActiveChange?.(rowIndex, false);
  };
  // An event removed mid-drag must not leave the grid's scrolling off.
  useEffect(() => () => onDragActiveChange?.(rowIndex, false), [onDragActiveChange, rowIndex]);

  // Only a bar that shows the event's real start and end can be moved; only its real end can be resized.
  const canMove = draggable && !segment.startsBefore && !segment.continuesAfter;
  const canResize = resizable && !event.allDay && !segment.continuesAfter;
  const { start, width, top } = box(segment, axis);
  const direction = isRTL ? -1 : 1;

  const change = (times: { start: Date; end: Date }, toRow: number = rowIndex): ResourceEventChangeInfo => ({
    event: event.source,
    ...times,
    resourceId: resourceIds[toRow] ?? null,
    previousResourceId: resourceIds[rowIndex] ?? null,
  });

  const move = useDragGesture({
    enabled: canMove,
    axis: 'both',
    // A tap must still reach the event's own press handler.
    claimOnStart: false,
    activationDistance: 6,
    cursor: 'grab',
    activeCursor: 'grabbing',
    onStart: () => onDragActiveChange?.(rowIndex, true),
    onMove: (point) => {
      const offsets = rowOffsets.current;
      const center = (offsets[rowIndex] ?? 0) + top + EVENT_BAR_HEIGHT / 2 + point.dy;
      update({
        minutes: dragToAxisDelta(point.dx * direction, axis, segment.start, segment.end, event.allDay ? axis.span : axis.slotDuration),
        rows: rowIndexAt(offsets, center) - rowIndex,
        resize: 0,
      });
    },
    onEnd: () => {
      const { minutes, rows } = latest.current;
      reset();
      if (minutes === 0 && rows === 0) return;
      onEventDrop?.(change(moveTimelineEvent(event, segment, axis, minutes), rowIndex + rows));
    },
    onCancel: reset,
  });

  const resize = useDragGesture({
    enabled: canResize,
    axis: 'x',
    cursor: 'ew-resize',
    onStart: () => onDragActiveChange?.(rowIndex, true),
    onMove: (point) =>
      update({ minutes: 0, rows: 0, resize: dragToResizeDelta(point.dx * direction, axis, segment.start, segment.end) }),
    onEnd: () => {
      const delta = latest.current.resize;
      reset();
      if (delta === 0) return;
      onEventResize?.(change(resizeTimelineEvent(event, segment, axis, delta)));
    },
    onCancel: reset,
  });

  const handleKeyDown = (keyEvent: WebKeyboardEvent) => {
    const { key, alt, shift, ctrl, meta } = readKey(keyEvent);
    if (!alt || ctrl || meta) return;
    const vertical = key === 'ArrowUp' ? -1 : key === 'ArrowDown' ? 1 : 0;
    const horizontal = (key === 'ArrowLeft' ? -1 : key === 'ArrowRight' ? 1 : 0) * direction;
    if (shift) {
      if (!canResize || horizontal === 0) return;
      consumeEvent(keyEvent);
      const next = resizeEvent(event, horizontal * axis.slotDuration, axis.slotDuration);
      if (next.end.getTime() !== event.end.getTime()) onEventResize?.(change(next));
      return;
    }
    if (!canMove) return;
    if (horizontal !== 0) {
      consumeEvent(keyEvent);
      onEventDrop?.(change(shiftTimelineEvent(event, horizontal * axis.slotDuration)));
    } else if (vertical !== 0) {
      consumeEvent(keyEvent);
      const target = rowIndex + vertical;
      // Resources do not continue past the first and last row.
      if (target < 0 || target >= rowCount) return;
      requestFocus?.(`${target}:${event.id}`);
      onEventDrop?.(change(moveTimelineEvent(event, segment, axis, 0), target));
    }
  };

  const active = move.isDragging || resize.isDragging;
  const offsets = rowOffsets.current;
  const translateX = axisToOffset(preview.minutes, axis) * direction;
  const translateY = (offsets[rowIndex + preview.rows] ?? 0) - (offsets[rowIndex] ?? 0);

  return (
    <View
      ref={move.ref}
      onLayout={move.onLayout}
      {...move.panHandlers}
      testID={`schedule-event-${event.id}`}
      style={[
        styles.wrapper,
        { start, top, width: Math.max(TIMELINE_MIN_BAR_WIDTH, width + axisToOffset(preview.resize, axis)) },
        canMove && move.surfaceStyle,
        active && styles.dragging,
        active && { transform: [{ translateX }, { translateY }] },
      ]}
    >
      <EventChip
        event={event}
        variant="bar"
        view="resource-timeline"
        locale={locale}
        labels={labels}
        startsBefore={segment.startsBefore}
        continuesAfter={segment.continuesAfter}
        renderEvent={renderEvent}
        onPress={onEventPress}
        hint={canMove || canResize ? labels.timelineDragHint : undefined}
        onKeyDown={canMove || canResize ? handleKeyDown : undefined}
        chipRef={(node) => registerEvent?.(`${rowIndex}:${event.id}`, node)}
      />
      {canResize ? (
        <View
          ref={resize.ref}
          onLayout={resize.onLayout}
          {...resize.panHandlers}
          {...a11yProps({ label: labels.resize(event.title), hidden: true })}
          testID="schedule-resize-handle"
          style={[styles.handle, resize.surfaceStyle, webStyle({ cursor: 'ew-resize' })]}
        />
      ) : null}
    </View>
  );
});
