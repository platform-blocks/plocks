import React, { useMemo } from 'react';
import type { View } from 'react-native';
import { factory, useStyleProps } from '@plocks/ui';

import { addDays, DEFAULT_WEEKEND_DAYS, getWeekDays, isDayOutOfRange, resolveFirstDayOfWeek, startOfWeek } from '../../core/dates';
import { useScheduleLabels, useScheduleLocale } from '../../core/labels';
import { formatViewTitle } from '../../core/navigation';
import { ScheduleHeader } from '../shared/ScheduleHeader';
import { useDateProp, useScheduleDate } from '../shared/useScheduleDate';
import { TimeGrid } from '../TimeGrid/TimeGrid';
import type { TimeGridViewProps } from '../TimeGrid/types';

export interface WeekViewProps extends TimeGridViewProps {
  /**
   * Narrowest a day column gets, in px. When the columns no longer fit, the
   * days scroll sideways while the time gutter stays in place.
   * @default 96
   */
  dayColumnMinWidth?: number;
}

/**
 * A week on a vertical time grid: seven day columns (five without weekend
 * days) that scroll sideways on narrow screens beside a fixed time gutter.
 */
export const WeekView = factory<{ props: WeekViewProps; ref: View }>((props, ref) => {
  const {
    date: dateProp,
    defaultDate,
    onDateChange,
    locale: localeProp,
    labels: labelsProp,
    withHeader = true,
    minDate: minDateProp,
    maxDate: maxDateProp,
    firstDayOfWeek: firstDayProp,
    withWeekendDays = true,
    weekendDays = DEFAULT_WEEKEND_DAYS,
    dayColumnMinWidth = 96,
    style,
    testID,
    ...gridProps
  } = props;
  const spacingStyles = useStyleProps(props);
  const labels = useScheduleLabels(labelsProp);
  const locale = useScheduleLocale(localeProp);
  const firstDayOfWeek = resolveFirstDayOfWeek(firstDayProp, locale);
  const [date, setDate] = useScheduleDate({ date: dateProp, defaultDate, onDateChange });
  const minDate = useDateProp(minDateProp);
  const maxDate = useDateProp(maxDateProp);
  const weekStart = startOfWeek(date, firstDayOfWeek).getTime();
  const days = useMemo(
    () => getWeekDays(new Date(weekStart), { firstDayOfWeek, withWeekendDays, weekendDays }),
    [weekStart, firstDayOfWeek, withWeekendDays, weekendDays]
  );
  const options = { firstDayOfWeek, withWeekendDays, weekendDays };

  return (
    <TimeGrid
      {...gridProps}
      rootRef={ref}
      style={[spacingStyles, style]}
      testID={testID}
      days={days}
      view="week"
      locale={locale}
      labels={labels}
      weekendDays={weekendDays}
      dayColumnMinWidth={Math.max(0, dayColumnMinWidth)}
      header={
        withHeader ? (
          <ScheduleHeader
            title={formatViewTitle(date, 'week', locale, options)}
            labels={labels}
            onPrevious={() => setDate(addDays(date, -7))}
            onNext={() => setDate(addDays(date, 7))}
            onToday={() => setDate(new Date())}
            previousDisabled={!!minDate && isDayOutOfRange(addDays(new Date(weekStart), -1), minDate, null)}
            nextDisabled={!!maxDate && isDayOutOfRange(addDays(new Date(weekStart), 7), null, maxDate)}
          />
        ) : null
      }
    />
  );
}, { displayName: 'WeekView' });
