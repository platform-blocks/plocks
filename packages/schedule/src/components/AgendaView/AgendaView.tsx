import React, { useCallback, useMemo } from 'react';
import { SectionList, StyleSheet, View } from 'react-native';
import {
  a11yProps,
  createThemedStyles,
  EmptyState,
  factory,
  resolveSpacing,
  Text,
  useStyleProps,
  useTheme,
  type PlocksTheme,
} from '@plocks/ui';

import { buildAgendaSections, type AgendaSection } from '../../core/agenda';
import { addDays, dayKey, DEFAULT_WEEKEND_DAYS, isDayOutOfRange, startOfDay } from '../../core/dates';
import { normalizeEvents } from '../../core/events';
import { formatDayLong } from '../../core/format';
import { useScheduleLabels, useScheduleLocale } from '../../core/labels';
import { formatViewTitle } from '../../core/navigation';
import type { DaySegment } from '../../core/types';
import { EventListItem } from '../shared/EventListItem';
import { ScheduleHeader } from '../shared/ScheduleHeader';
import { useDateProp, useScheduleDate } from '../shared/useScheduleDate';
import type { AgendaViewProps } from './types';

const px = (value: number | 'auto'): number => (typeof value === 'number' ? value : 0);

const getStyles = createThemedStyles((theme: PlocksTheme) =>
  StyleSheet.create({
    root: { flexShrink: 1 },
    list: { flexGrow: 0, flexShrink: 1 },
    empty: { flexGrow: 1 },
    dayHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: px(resolveSpacing(theme, 'md')),
      paddingVertical: px(resolveSpacing(theme, 'xs')),
      backgroundColor: theme.backgrounds.subtle,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: theme.backgrounds.border,
    },
    dayTitle: { color: theme.text.primary },
    dayTitleToday: { color: theme.colors.primary[6] ?? theme.text.primary },
    dayCount: { color: theme.text.muted },
  })
);

const keyExtractor = (segment: DaySegment) => `${segment.event.id}:${dayKey(segment.date)}`;

/**
 * Events grouped by day in a virtualized list with sticky day headers; a
 * multi-day event is listed under each day it touches.
 */
export const AgendaView = factory<{ props: AgendaViewProps; ref: View }>((props, ref) => {
  const {
    events,
    date: dateProp,
    defaultDate,
    onDateChange,
    locale: localeProp,
    weekendDays = DEFAULT_WEEKEND_DAYS,
    withWeekendDays = true,
    highlightToday = true,
    minDate: minDateProp,
    maxDate: maxDateProp,
    labels: labelsProp,
    renderEvent,
    onEventPress,
    withHeader = true,
    numberOfDays = 30,
    hideEmptyDays = true,
    stickyDayHeaders = true,
    renderDayHeader,
    emptyState,
    refreshing,
    onRefresh,
    listProps,
    style,
    testID,
  } = props;
  const theme = useTheme();
  const styles = getStyles(theme);
  const spacingStyles = useStyleProps(props);
  const labels = useScheduleLabels(labelsProp);
  const locale = useScheduleLocale(localeProp);
  const [date, setDate] = useScheduleDate({ date: dateProp, defaultDate, onDateChange });
  const minDate = useDateProp(minDateProp);
  const maxDate = useDateProp(maxDateProp);
  const days = Math.max(1, Math.floor(numberOfDays));

  const startKey = startOfDay(date).getTime();
  const normalized = useMemo(() => normalizeEvents(events), [events]);
  const sections = useMemo(
    () => buildAgendaSections(normalized, new Date(startKey), days, { hideEmptyDays, withWeekendDays, weekendDays }),
    [normalized, startKey, days, hideEmptyDays, withWeekendDays, weekendDays]
  );

  const todayKey = highlightToday ? dayKey(new Date()) : null;

  const renderItem = useCallback(
    ({ item }: { item: DaySegment }) => (
      <EventListItem
        event={item.event}
        segment={item}
        view="agenda"
        locale={locale}
        labels={labels}
        renderEvent={renderEvent}
        onPress={onEventPress}
      />
    ),
    [labels, locale, onEventPress, renderEvent]
  );

  const renderSectionHeader = useCallback(
    ({ section }: { section: AgendaSection }) => {
      const today = section.key === todayKey;
      if (renderDayHeader) return <>{renderDayHeader(section.date, { today, count: section.data.length })}</>;
      return (
        <View style={styles.dayHeader}>
          <Text
            size="sm"
            fw="semibold"
            style={today ? styles.dayTitleToday : styles.dayTitle}
            {...a11yProps({ role: 'heading', level: 3 })}
          >
            {formatDayLong(section.date, locale)}
          </Text>
          <Text size="xs" style={styles.dayCount}>
            {labels.eventCount(section.data.length)}
          </Text>
        </View>
      );
    },
    [labels, locale, renderDayHeader, styles, todayKey]
  );

  const empty =
    emptyState !== undefined ? emptyState : <EmptyState title={labels.noEvents} description={labels.noEventsDescription} />;

  return (
    <View ref={ref} style={[styles.root, spacingStyles, style]} testID={testID}>
      {withHeader ? (
        <ScheduleHeader
          title={formatViewTitle(date, 'agenda', locale, { agendaDays: days })}
          labels={labels}
          onPrevious={() => setDate(addDays(date, -days))}
          onNext={() => setDate(addDays(date, days))}
          onToday={() => setDate(new Date())}
          previousDisabled={!!minDate && isDayOutOfRange(addDays(new Date(startKey), -1), minDate, null)}
          nextDisabled={!!maxDate && isDayOutOfRange(addDays(new Date(startKey), days), null, maxDate)}
        />
      ) : null}
      <SectionList
        stickySectionHeadersEnabled={stickyDayHeaders}
        ListEmptyComponent={empty}
        {...listProps}
        sections={sections}
        keyExtractor={listProps?.keyExtractor ?? keyExtractor}
        renderItem={renderItem}
        renderSectionHeader={renderSectionHeader}
        refreshing={onRefresh ? !!refreshing : undefined}
        onRefresh={onRefresh}
        style={[styles.list, listProps?.style]}
        contentContainerStyle={[sections.length === 0 && styles.empty, listProps?.contentContainerStyle]}
      />
    </View>
  );
}, { displayName: 'AgendaView' });
