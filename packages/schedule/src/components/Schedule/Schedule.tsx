import React, { useCallback, useMemo } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import { factory, SegmentedControl, useControllableState, useStyleProps } from '@plocks/ui';

import { addDays, DEFAULT_WEEKEND_DAYS, isDayOutOfRange, resolveFirstDayOfWeek } from '../../core/dates';
import { getViewLabel, useScheduleLabels, useScheduleLocale } from '../../core/labels';
import { formatViewTitle, getViewRange, shiftDate } from '../../core/navigation';
import type { ScheduleViewType } from '../../core/types';
import { AgendaView } from '../AgendaView/AgendaView';
import { DayView } from '../DayView/DayView';
import { MobileMonthView } from '../MobileMonthView/MobileMonthView';
import { MonthView } from '../MonthView/MonthView';
import { ResourceDayView } from '../ResourceDayView/ResourceDayView';
import { ResourceTimelineView } from '../ResourceTimelineView/ResourceTimelineView';
import { useIsNarrow } from '../shared/DayEventsDialog';
import { ScheduleHeader } from '../shared/ScheduleHeader';
import { useDateProp, useScheduleDate } from '../shared/useScheduleDate';
import { WeekView } from '../WeekView/WeekView';
import { YearView } from '../YearView/YearView';
import type { ScheduleProps } from './types';

const DEFAULT_VIEWS: ScheduleViewType[] = ['day', 'week', 'month', 'agenda'];
const isResourceView = (view: ScheduleViewType) => view === 'resource-day' || view === 'resource-timeline';

const styles = StyleSheet.create({
  // Fills its container even in a centering parent; the horizontal axis would otherwise set the width.
  root: { alignSelf: 'stretch', flexShrink: 1, minHeight: 0, minWidth: 0 },
  view: { flexGrow: 0, flexShrink: 1, minHeight: 0 },
});

/**
 * An event calendar: a header (title, previous / next / today, view switcher)
 * over a day, week, month or agenda view that share one date and one set of
 * events. On phone-sized viewports the month is shown as `MobileMonthView`.
 * A year view and — given `resources` — a resource day view and a resource
 * timeline join the switcher when `views` lists them.
 */
export const Schedule = factory<{ props: ScheduleProps; ref: View }>((props, ref) => {
  const {
    view: viewProp,
    defaultView,
    onViewChange,
    views: viewsProp = DEFAULT_VIEWS,
    resources,
    withUnassigned,
    yearDayPressView = 'day',
    yearViewProps,
    resourceDayViewProps,
    resourceTimelineViewProps,
    compact: compactProp,
    headerSection,
    monthViewProps,
    mobileMonthViewProps,
    weekViewProps,
    dayViewProps,
    agendaViewProps,
    // Shared by every view
    events,
    date: dateProp,
    defaultDate,
    onDateChange,
    locale: localeProp,
    firstDayOfWeek: firstDayProp,
    weekendDays = DEFAULT_WEEKEND_DAYS,
    withWeekendDays = true,
    highlightToday,
    minDate: minDateProp,
    maxDate: maxDateProp,
    labels: labelsProp,
    renderEvent,
    onEventPress,
    withHeader = true,
    // Day and week views
    slotDuration,
    slotLabelInterval,
    slotHeight,
    minTime,
    maxTime,
    businessHours,
    withAllDayRow,
    withCurrentTimeIndicator,
    scrollToCurrentTime,
    initialScrollTime,
    onSlotPress,
    onDayPress,
    withEventsDragAndDrop,
    withEventResize,
    onEventDrop,
    onEventResize,
    style,
    testID,
  } = props;
  const spacingStyles = useStyleProps(props);
  const narrow = useIsNarrow();
  const compact = compactProp ?? narrow;
  const labels = useScheduleLabels(labelsProp);
  const locale = useScheduleLocale(localeProp);
  const firstDayOfWeek = resolveFirstDayOfWeek(firstDayProp, locale);
  const [date, setDate] = useScheduleDate({ date: dateProp, defaultDate, onDateChange });
  const minDate = useDateProp(minDateProp);
  const maxDate = useDateProp(maxDateProp);

  // Without resources the resource views have nothing to show: they are not offered.
  const views = useMemo(
    () => (resources ? viewsProp : viewsProp.filter((item) => !isResourceView(item))),
    [resources, viewsProp]
  );
  const [requestedView, setView] = useControllableState<ScheduleViewType>({
    value: viewProp,
    defaultValue: defaultView,
    finalValue: views.includes('month') ? 'month' : (views[0] ?? 'month'),
    onChange: onViewChange,
  });
  const view = isResourceView(requestedView) && !resources ? (views[0] ?? 'month') : requestedView;
  const agendaDays = Math.max(1, Math.floor(agendaViewProps?.numberOfDays ?? 30));
  const timelineRange = resourceTimelineViewProps?.range ?? 'day';
  const rangeOptions = useMemo(
    () => ({ firstDayOfWeek, withWeekendDays, weekendDays, agendaDays, timelineRange }),
    [firstDayOfWeek, withWeekendDays, weekendDays, agendaDays, timelineRange]
  );
  const range = getViewRange(date, view, rangeOptions);

  const openDay = useCallback(
    (day: Date) => {
      setDate(day);
      if (views.includes('day')) setView('day');
      onDayPress?.(day);
    },
    [onDayPress, setDate, setView, views]
  );

  const openYearDay = useCallback(
    (day: Date) => {
      setDate(day);
      if (views.includes(yearDayPressView)) setView(yearDayPressView);
      onDayPress?.(day);
    },
    [onDayPress, setDate, setView, views, yearDayPressView]
  );
  const openMonth = useCallback(
    (month: Date) => {
      setDate(month);
      if (views.includes('month')) setView('month');
    },
    [setDate, setView, views]
  );

  const shared = {
    events,
    date,
    onDateChange: setDate,
    locale,
    firstDayOfWeek,
    weekendDays,
    withWeekendDays,
    highlightToday,
    minDate: minDateProp,
    maxDate: maxDateProp,
    labels,
    renderEvent,
    onEventPress,
    withHeader: false,
    style: styles.view,
  };
  const timeGrid = {
    slotDuration,
    slotLabelInterval,
    slotHeight,
    minTime,
    maxTime,
    businessHours,
    withAllDayRow,
    withCurrentTimeIndicator,
    scrollToCurrentTime,
    initialScrollTime,
    onSlotPress,
    withEventsDragAndDrop,
    withEventResize,
    onEventDrop,
    onEventResize,
  };

  let content: React.ReactNode;
  if (view === 'day') {
    content = <DayView {...shared} {...timeGrid} onDayPress={onDayPress} {...dayViewProps} />;
  } else if (view === 'week') {
    content = <WeekView {...shared} {...timeGrid} onDayPress={openDay} {...weekViewProps} />;
  } else if (view === 'agenda') {
    content = <AgendaView {...shared} {...agendaViewProps} />;
  } else if (view === 'resource-day' && resources) {
    content = (
      <ResourceDayView {...shared} {...timeGrid} resources={resources} withUnassigned={withUnassigned} {...resourceDayViewProps} />
    );
  } else if (view === 'resource-timeline' && resources) {
    content = (
      <ResourceTimelineView
        {...shared}
        resources={resources}
        withUnassigned={withUnassigned}
        slotDuration={slotDuration}
        slotLabelInterval={slotLabelInterval}
        minTime={minTime}
        maxTime={maxTime}
        businessHours={businessHours}
        withCurrentTimeIndicator={withCurrentTimeIndicator}
        scrollToCurrentTime={scrollToCurrentTime}
        initialScrollTime={initialScrollTime}
        onSlotPress={onSlotPress}
        withEventsDragAndDrop={withEventsDragAndDrop}
        withEventResize={withEventResize}
        onEventDrop={onEventDrop}
        onEventResize={onEventResize}
        {...resourceTimelineViewProps}
      />
    );
  } else if (view === 'year') {
    const { renderEvent: _renderEvent, onEventPress: _onEventPress, ...yearShared } = shared;
    content = (
      <ScrollView style={styles.view} testID="schedule-year-scroll">
        <YearView
          {...yearShared}
          style={undefined}
          selectedDate={date}
          onDatePress={openYearDay}
          onMonthPress={openMonth}
          {...yearViewProps}
        />
      </ScrollView>
    );
  } else {
    // A month has a natural height; inside a height-constrained schedule it scrolls instead of overflowing.
    content = (
      <ScrollView style={styles.view} testID="schedule-month-scroll">
        {compact ? (
          <MobileMonthView
            {...shared}
            style={undefined}
            selectedDate={date}
            onSelectedDateChange={setDate}
            onDayPress={onDayPress}
            {...mobileMonthViewProps}
          />
        ) : (
          <MonthView {...shared} style={undefined} onDayPress={onDayPress} {...monthViewProps} />
        )}
      </ScrollView>
    );
  }

  return (
    <View ref={ref} style={[styles.root, spacingStyles, style]} testID={testID}>
      {withHeader ? (
        <ScheduleHeader
          title={formatViewTitle(date, view, locale, rangeOptions)}
          labels={labels}
          onPrevious={() => setDate(shiftDate(date, view, -1, rangeOptions))}
          onNext={() => setDate(shiftDate(date, view, 1, rangeOptions))}
          onToday={() => setDate(new Date())}
          previousDisabled={!!minDate && isDayOutOfRange(addDays(range.start, -1), minDate, null)}
          nextDisabled={!!maxDate && isDayOutOfRange(range.end, null, maxDate)}
        >
          {views.length > 1 ? (
            <SegmentedControl
              size="sm"
              accessibilityLabel={labels.view}
              value={view}
              onChange={(next) => setView(next as ScheduleViewType)}
              data={views.map((item) => ({ value: item, label: getViewLabel(labels, item) }))}
            />
          ) : null}
          {headerSection}
        </ScheduleHeader>
      ) : null}
      {content}
    </View>
  );
}, { displayName: 'Schedule' });
