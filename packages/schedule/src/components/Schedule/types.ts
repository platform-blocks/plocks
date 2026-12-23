import type { ReactNode } from 'react';

import type { ScheduleResource, ScheduleViewType } from '../../core/types';
import type { AgendaViewProps } from '../AgendaView/types';
import type { MobileMonthViewProps } from '../MobileMonthView/types';
import type { MonthViewProps } from '../MonthView/types';
import type { ResourceDayViewProps } from '../ResourceDayView/types';
import type { ResourceTimelineViewProps } from '../ResourceTimelineView/types';
import type { TimeGridViewProps } from '../TimeGrid/types';
import type { WeekViewProps } from '../WeekView/WeekView';
import type { YearViewProps } from '../YearView/types';

type ViewOnly<T> = Partial<Omit<T, 'events' | 'date' | 'defaultDate' | 'onDateChange' | 'withHeader'>>;

/**
 * `Schedule` takes the props shared by every view, plus the time-grid props
 * (`slotDuration`, `businessHours`, `onSlotPress`, drag and drop…), which go to
 * the day, week and resource views. In the resource views `onEventDrop` and
 * `onEventResize` also report `resourceId` and `previousResourceId`.
 */
export interface ScheduleProps extends TimeGridViewProps {
  /** The view shown (controlled). */
  view?: ScheduleViewType;
  /** Initial view while uncontrolled. @default 'month' */
  defaultView?: ScheduleViewType;
  /** Called when the view changes. */
  onViewChange?: (view: ScheduleViewType) => void;
  /**
   * Views offered by the switcher, in order. `'year'`, `'resource-day'` and
   * `'resource-timeline'` are offered only when listed here, and the two
   * resource views only while `resources` is set.
   * @default ['day', 'week', 'month', 'agenda']
   */
  views?: ScheduleViewType[];
  /**
   * Resources (rooms, people…) of the `'resource-day'` and
   * `'resource-timeline'` views. Events name theirs through `resourceId` /
   * `resourceIds`. Keep the array's identity stable between renders.
   */
  resources?: ReadonlyArray<ScheduleResource>;
  /**
   * Resource views: add an "Unassigned" column / row for the events that name
   * no listed resource. Without it those events are not shown there. @default false
   */
  withUnassigned?: boolean;
  /** The view a day of the year view opens (when it is among `views`). @default 'day' */
  yearDayPressView?: 'day' | 'month';
  /**
   * Use the phone layout: the month becomes `MobileMonthView` (dots and the
   * selected day's events) and the header wraps. By default this follows the
   * viewport — on below the `md` breakpoint.
   */
  compact?: boolean;
  /** Content at the end of the header, after the view switcher. */
  headerSection?: ReactNode;
  /** Extra props for the month view. */
  monthViewProps?: ViewOnly<MonthViewProps>;
  /** Extra props for the phone month view. */
  mobileMonthViewProps?: ViewOnly<MobileMonthViewProps>;
  /** Extra props for the week view. */
  weekViewProps?: ViewOnly<WeekViewProps>;
  /** Extra props for the day view. */
  dayViewProps?: ViewOnly<TimeGridViewProps>;
  /** Extra props for the agenda view. */
  agendaViewProps?: ViewOnly<AgendaViewProps>;
  /** Extra props for the year view. */
  yearViewProps?: ViewOnly<YearViewProps>;
  /** Extra props for the resource day view. */
  resourceDayViewProps?: ViewOnly<Omit<ResourceDayViewProps, 'resources'>>;
  /** Extra props for the resource timeline view (`range: 'week'`, `slotWidth`…). */
  resourceTimelineViewProps?: ViewOnly<Omit<ResourceTimelineViewProps, 'resources'>>;
}
