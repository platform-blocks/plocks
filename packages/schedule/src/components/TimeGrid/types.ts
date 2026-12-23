import type { BusinessHours, ResourceId, ScheduleEvent, ScheduleSlot, TimeInput } from '../../core/types';
import type { ScheduleViewBaseProps } from '../shared/types';

/** New times of an event after a drag, a resize, or their keyboard equivalents. */
export interface EventChangeInfo {
  /** The event that was moved or resized. */
  event: ScheduleEvent;
  /** Its new start. */
  start: Date;
  /** Its new end. */
  end: Date;
  /** Resource views only: the resource the event is on now; `null` is the unassigned column / row. */
  resourceId?: ResourceId | null;
  /** Resource views only: the resource it was on before. */
  previousResourceId?: ResourceId | null;
}

/** What a resource view reports after a drag, a resize, or their keyboard equivalents. */
export interface ResourceEventChangeInfo extends EventChangeInfo {
  /** The resource the event is on now; `null` is the unassigned column / row. */
  resourceId: ResourceId | null;
  /** The resource it was dragged from (the same as `resourceId` when only its times changed). */
  previousResourceId: ResourceId | null;
}

/** Props shared by `DayView` and `WeekView`. */
export interface TimeGridViewProps extends ScheduleViewBaseProps {
  /** Length of a slot in minutes. @default 30 */
  slotDuration?: number;
  /** Minutes between time labels in the gutter. @default 60 */
  slotLabelInterval?: number;
  /** Height of a slot in px. @default 24 */
  slotHeight?: number;
  /** First time shown. @default '00:00' */
  minTime?: TimeInput;
  /** Last time shown. @default '24:00' */
  maxTime?: TimeInput;
  /**
   * Business hours; the time outside them is shaded. Times are exact
   * (`'08:30'`, or minutes such as `510`) and need not fall on a slot.
   */
  businessHours?: BusinessHours | BusinessHours[];
  /** Show the all-day row above the grid. @default true */
  withAllDayRow?: boolean;
  /** Show the current-time line on today's column. @default true */
  withCurrentTimeIndicator?: boolean;
  /** Open scrolled to the current time when today is shown. @default true */
  scrollToCurrentTime?: boolean;
  /** Time to open at when today is not shown (or `scrollToCurrentTime` is off). @default the start of business hours */
  initialScrollTime?: TimeInput;
  /** Called when an empty slot is pressed — the place to create an event. Makes the slots pressable. */
  onSlotPress?: (slot: ScheduleSlot) => void;
  /** Called when a day header is pressed. */
  onDayPress?: (date: Date) => void;
  /** Let timed events be dragged to another time or day. Web keyboard: Alt + arrow keys. @default false */
  withEventsDragAndDrop?: boolean;
  /** Let timed events be resized from their bottom edge. Web keyboard: Alt + Shift + up / down. @default false */
  withEventResize?: boolean;
  /** Called when an event was dropped at a new time. Update `events` to apply it. */
  onEventDrop?: (info: EventChangeInfo) => void;
  /** Called when an event was resized. Update `events` to apply it. */
  onEventResize?: (info: EventChangeInfo) => void;
}
