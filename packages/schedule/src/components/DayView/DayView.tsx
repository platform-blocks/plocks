import React, { useMemo } from 'react';
import type { View } from 'react-native';
import { factory, useStyleProps } from '@plocks/ui';

import { addDays, DEFAULT_WEEKEND_DAYS, isDayOutOfRange, startOfDay } from '../../core/dates';
import { useScheduleLabels, useScheduleLocale } from '../../core/labels';
import { formatViewTitle, shiftDate } from '../../core/navigation';
import { ScheduleHeader } from '../shared/ScheduleHeader';
import { useDateProp, useScheduleDate } from '../shared/useScheduleDate';
import { TimeGrid } from '../TimeGrid/TimeGrid';
import type { TimeGridViewProps } from '../TimeGrid/types';

export type DayViewProps = TimeGridViewProps;

/**
 * One day on a vertical time grid: slots, an all-day row, overlapping events
 * side by side, business-hour shading and the current-time line. Give it a
 * height (`h`, `mah`, or a flex parent) to scroll inside it.
 */
export const DayView = factory<{ props: DayViewProps; ref: View }>((props, ref) => {
  const {
    date: dateProp,
    defaultDate,
    onDateChange,
    locale: localeProp,
    labels: labelsProp,
    withHeader = true,
    minDate: minDateProp,
    maxDate: maxDateProp,
    withWeekendDays = true,
    weekendDays = DEFAULT_WEEKEND_DAYS,
    style,
    testID,
    ...gridProps
  } = props;
  const spacingStyles = useStyleProps(props);
  const labels = useScheduleLabels(labelsProp);
  const locale = useScheduleLocale(localeProp);
  const [date, setDate] = useScheduleDate({ date: dateProp, defaultDate, onDateChange });
  const minDate = useDateProp(minDateProp);
  const maxDate = useDateProp(maxDateProp);
  const dayStart = startOfDay(date).getTime();
  const days = useMemo(() => [new Date(dayStart)], [dayStart]);
  const options = { withWeekendDays, weekendDays };

  return (
    <TimeGrid
      {...gridProps}
      rootRef={ref}
      style={[spacingStyles, style]}
      testID={testID}
      days={days}
      view="day"
      locale={locale}
      labels={labels}
      weekendDays={weekendDays}
      dayColumnMinWidth={0}
      header={
        withHeader ? (
          <ScheduleHeader
            title={formatViewTitle(date, 'day', locale)}
            labels={labels}
            onPrevious={() => setDate(shiftDate(date, 'day', -1, options))}
            onNext={() => setDate(shiftDate(date, 'day', 1, options))}
            onToday={() => setDate(new Date())}
            previousDisabled={!!minDate && isDayOutOfRange(addDays(date, -1), minDate, null)}
            nextDisabled={!!maxDate && isDayOutOfRange(addDays(date, 1), null, maxDate)}
          />
        ) : null
      }
    />
  );
}, { displayName: 'DayView' });
