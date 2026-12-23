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
import type { ResourceDayViewProps } from './types';

/**
 * One day with a time-grid column per resource (rooms, people…) beside a
 * shared time gutter. The columns scroll sideways when they do not fit, each
 * has its own all-day cell, and an event can be dragged to another time or
 * another resource (web keyboard: Alt + arrow keys).
 *
 * Events that name no listed resource are left out unless `withUnassigned`
 * adds a column for them.
 */
export const ResourceDayView = factory<{ props: ResourceDayViewProps; ref: View }>((props, ref) => {
  const {
    resources,
    withUnassigned = false,
    resourceColumnMinWidth = 140,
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
    onEventDrop,
    onEventResize,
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
      // In resource mode the grid reports `ResourceEventChangeInfo`.
      onEventDrop={onEventDrop as TimeGridViewProps['onEventDrop']}
      onEventResize={onEventResize as TimeGridViewProps['onEventResize']}
      rootRef={ref}
      style={[spacingStyles, style]}
      testID={testID}
      days={days}
      view="resource-day"
      resources={resources}
      withUnassigned={withUnassigned}
      locale={locale}
      labels={labels}
      weekendDays={weekendDays}
      dayColumnMinWidth={Math.max(0, resourceColumnMinWidth)}
      header={
        withHeader ? (
          <ScheduleHeader
            title={formatViewTitle(date, 'resource-day', locale)}
            labels={labels}
            onPrevious={() => setDate(shiftDate(date, 'resource-day', -1, options))}
            onNext={() => setDate(shiftDate(date, 'resource-day', 1, options))}
            onToday={() => setDate(new Date())}
            previousDisabled={!!minDate && isDayOutOfRange(addDays(date, -1), minDate, null)}
            nextDisabled={!!maxDate && isDayOutOfRange(addDays(date, 1), null, maxDate)}
          />
        ) : null
      }
    />
  );
}, { displayName: 'ResourceDayView' });
