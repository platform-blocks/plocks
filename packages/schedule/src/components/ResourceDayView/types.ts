import type { ScheduleResource } from '../../core/types';
import type { ResourceEventChangeInfo, TimeGridViewProps } from '../TimeGrid/types';

export interface ResourceDayViewProps extends Omit<TimeGridViewProps, 'onDayPress' | 'onEventDrop' | 'onEventResize'> {
  /**
   * The resources, one column each, in display order. An event is shown in the
   * column of every resource it names through `resourceId` / `resourceIds`.
   * Keep the array's identity stable between renders: the layout is memoized on it.
   */
  resources: ReadonlyArray<ScheduleResource>;
  /**
   * Add a last "Unassigned" column for the events that name no listed
   * resource. Without it those events are not shown. @default false
   */
  withUnassigned?: boolean;
  /**
   * Narrowest a resource column gets, in px. When the columns no longer fit,
   * they scroll sideways while the time gutter stays in place.
   * @default 140
   */
  resourceColumnMinWidth?: number;
  /**
   * Called when an event was dropped at a new time or on another resource
   * (`resourceId`; `null` is the unassigned column). Update `events` to apply it.
   */
  onEventDrop?: (info: ResourceEventChangeInfo) => void;
  /** Called when an event was resized. Update `events` to apply it. */
  onEventResize?: (info: ResourceEventChangeInfo) => void;
}
