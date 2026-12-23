import type { DateInput } from '../../core/types';
import type { ScheduleViewBaseProps } from '../shared/types';

export interface YearViewProps extends Omit<ScheduleViewBaseProps, 'renderEvent' | 'onEventPress'> {
  /**
   * The day marked as selected. `null` marks none.
   * @default the view's `date`
   */
  selectedDate?: DateInput | null;
  /**
   * Columns of months. By default the view measures itself and uses 4, 3, 2
   * or 1 — as many as fit `monthMinWidth`.
   */
  columns?: 1 | 2 | 3 | 4;
  /** Narrowest a month gets before the view drops a column, in px. @default 220 */
  monthMinWidth?: number;
  /** Called when a day is pressed (or activated from the keyboard). */
  onDatePress?: (date: Date) => void;
  /** Called with the first day of a month when its title is pressed. Makes the titles pressable. */
  onMonthPress?: (month: Date) => void;
}
