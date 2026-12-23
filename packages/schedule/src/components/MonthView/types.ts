import type { ReactNode } from 'react';
import type { PressableProps } from 'react-native';

import type { ScheduleEvent } from '../../core/types';
import type { ScheduleViewBaseProps } from '../shared/types';

/** State of a day cell, passed to `renderDay`. */
export interface MonthDayContext {
  /** The day is the current day. */
  today: boolean;
  /** The day belongs to the previous or next month. */
  outside: boolean;
  /** The day is a weekend day. */
  weekend: boolean;
  /** The day is outside `minDate` / `maxDate`. */
  disabled: boolean;
  /** The day is selected (`MobileMonthView`). */
  selected: boolean;
  /** Every event of the day. */
  events: ScheduleEvent[];
}

export interface MonthViewProps extends ScheduleViewBaseProps {
  /** Event rows shown per day before the rest collapses into "+N more". @default 3 */
  maxEventsPerDay?: number;
  /** Always render six week rows, so the grid keeps its height while paging. @default false */
  consistentWeeks?: boolean;
  /** Called when a day is pressed (or activated from the keyboard). */
  onDayPress?: (date: Date) => void;
  /**
   * Called when "+N more" is pressed, instead of opening the built-in list of
   * that day's events.
   */
  onMorePress?: (date: Date, events: ScheduleEvent[]) => void;
  /** Replaces the day number. */
  renderDay?: (date: Date, context: MonthDayContext) => ReactNode;
  /** Extra props for a day cell (`style`, `testID`, `onLongPress`…). */
  getDayProps?: (date: Date) => Partial<PressableProps>;
}
