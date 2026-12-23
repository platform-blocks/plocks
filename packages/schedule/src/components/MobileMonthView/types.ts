import type { ReactNode } from 'react';
import type { PressableProps } from 'react-native';

import type { DateInput } from '../../core/types';
import type { MonthDayContext } from '../MonthView/types';
import type { ScheduleViewBaseProps } from '../shared/types';

export interface MobileMonthViewProps extends ScheduleViewBaseProps {
  /** The day whose events are listed under the grid (controlled). */
  selectedDate?: DateInput;
  /** Initially selected day while uncontrolled. @default the shown date */
  defaultSelectedDate?: DateInput;
  /** Called when a day is selected. */
  onSelectedDateChange?: (date: Date) => void;
  /** Called when a day is pressed (after it is selected). */
  onDayPress?: (date: Date) => void;
  /** Most event dots under a day. @default 3 */
  maxDots?: number;
  /** Always render six week rows, so the grid keeps its height while paging. @default true */
  consistentWeeks?: boolean;
  /** Show the selected day's events under the grid. @default true */
  withAgenda?: boolean;
  /** Replaces the day number and its dots. */
  renderDay?: (date: Date, context: MonthDayContext) => ReactNode;
  /** Extra props for a day cell (`style`, `testID`, `onLongPress`…). */
  getDayProps?: (date: Date) => Partial<PressableProps>;
}
