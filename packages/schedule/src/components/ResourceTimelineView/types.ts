import type { ReactNode } from 'react';

import type { BusinessHours, ScheduleResource, ScheduleSlot, TimeInput } from '../../core/types';
import type { ScheduleViewBaseProps } from '../shared/types';
import type { ResourceEventChangeInfo } from '../TimeGrid/types';

export interface ResourceTimelineViewProps extends ScheduleViewBaseProps {
  /**
   * The resources, one row each, in display order. An event is shown in the
   * row of every resource it names through `resourceId` / `resourceIds`.
   * Keep the array's identity stable between renders: the layout is memoized on it.
   */
  resources: ReadonlyArray<ScheduleResource>;
  /**
   * Add a last "Unassigned" row for the events that name no listed resource.
   * Without it those events are not shown. @default false
   */
  withUnassigned?: boolean;
  /** What the time axis covers: the day of `date`, or its week. @default 'day' */
  range?: 'day' | 'week';
  /** Length of a slot in minutes. @default 60 */
  slotDuration?: number;
  /** Minutes between time labels on the axis. @default 60 */
  slotLabelInterval?: number;
  /**
   * Width of a slot in px. Slots grow past it to fill the view when the whole
   * axis is narrower than the room it has. @default 64
   */
  slotWidth?: number;
  /** First time of a day shown. @default '00:00' */
  minTime?: TimeInput;
  /** Last time of a day shown. @default '24:00' */
  maxTime?: TimeInput;
  /** Business hours; the time outside them is shaded. */
  businessHours?: BusinessHours | BusinessHours[];
  /** Width of the pinned column of resource names, in px. @default 160 */
  resourceColumnWidth?: number;
  /** Replaces the content of a resource's name cell. `null` is the unassigned row. */
  renderResource?: (resource: ScheduleResource | null) => ReactNode;
  /** Show the current-time line when today is on the axis. @default true */
  withCurrentTimeIndicator?: boolean;
  /** Open scrolled to the current time when today is on the axis. @default true */
  scrollToCurrentTime?: boolean;
  /** Time of the first day to open at otherwise. @default the start of business hours */
  initialScrollTime?: TimeInput;
  /**
   * Called when an empty slot is pressed, with the slot's times and
   * `resourceId` (`null` for the unassigned row). Makes the slots pressable.
   */
  onSlotPress?: (slot: ScheduleSlot) => void;
  /**
   * Let events be dragged to another time (horizontally) or another resource
   * (vertically). Web keyboard: Alt + left / right moves in time, Alt + up /
   * down moves to the previous / next resource. @default false
   */
  withEventsDragAndDrop?: boolean;
  /** Let timed events be resized from their end edge. Web keyboard: Alt + Shift + left / right. @default false */
  withEventResize?: boolean;
  /**
   * Called when an event was dropped at a new time or on another resource
   * (`resourceId`; `null` is the unassigned row). Update `events` to apply it.
   */
  onEventDrop?: (info: ResourceEventChangeInfo) => void;
  /** Called when an event was resized. Update `events` to apply it. */
  onEventResize?: (info: ResourceEventChangeInfo) => void;
}
