import type { BaseProps } from '@plocks/ui';
import type { DateInput, RenderEvent, ScheduleEvent } from '../../core/types';
import type { ScheduleLabels } from '../../core/labels';

/** Props shared by every schedule view. */
export interface ScheduleViewBaseProps extends BaseProps {
  /** Events to show. Keep the array's identity stable between renders: the layout is memoized on it. */
  events?: ReadonlyArray<ScheduleEvent>;
  /** The date the view shows (controlled). */
  date?: DateInput;
  /** Initial date while uncontrolled. @default today */
  defaultDate?: DateInput;
  /** Called when the view moves to another date. */
  onDateChange?: (date: Date) => void;
  /** BCP 47 locale for names and times. @default the provider's locale */
  locale?: string;
  /** First day of the week, `0` (Sunday) – `6` (Saturday). @default the locale's */
  firstDayOfWeek?: number;
  /** Days treated as the weekend. @default [0, 6] */
  weekendDays?: readonly number[];
  /** Show weekend days. @default true */
  withWeekendDays?: boolean;
  /** Mark the current day. @default true */
  highlightToday?: boolean;
  /** Earliest day that can be reached. */
  minDate?: DateInput;
  /** Latest day that can be reached. */
  maxDate?: DateInput;
  /** Overrides for the built-in strings. */
  labels?: Partial<ScheduleLabels>;
  /** Custom event content; the pressable wrapper and its accessible name stay in place. */
  renderEvent?: RenderEvent;
  /** Called when an event is pressed. */
  onEventPress?: (event: ScheduleEvent) => void;
  /** Show the title with previous / next / today controls. @default true */
  withHeader?: boolean;
}
