import type { BaseProps } from '@plocks/ui';
import type {
  CalendarProps as CoreCalendarProps,
  CalendarType,
  CalendarValue,
  CalendarLevel,
} from '../Calendar/types';

/** Header select options lifted from `calendarProps` (see Calendar). */
export type CalendarLevelSelectProps = Pick<CoreCalendarProps, 'withNativeLevelSelect' | 'yearsSelectRange'>;

export interface DatePickerProps extends BaseProps, CalendarLevelSelectProps {
  /** Selected value; type depends on `type` prop */
  value?: CalendarValue;
  /** Initial value for uncontrolled usage */
  defaultValue?: CalendarValue;
  /** Called when value changes */
  onChange?: (value: CalendarValue) => void;
  /** Selection behavior */
  type?: CalendarType; // 'single' | 'multiple' | 'range'
  /** Pass-through customization for underlying Calendar */
  calendarProps?: Partial<CoreCalendarProps>;

  /**
   * Accessible name of the inline calendar, exposed as a `group` around it
   * (every day stays individually reachable by screen readers).
   */
  accessibilityLabel?: string;
  /** Extra description of the inline calendar (native `accessibilityHint`). */
  accessibilityHint?: string;
}

// Re-export core calendar related types
export type { CalendarType, CalendarValue, CalendarLevel };
