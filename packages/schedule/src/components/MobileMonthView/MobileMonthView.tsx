import React, { useCallback, useMemo } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import {
  a11yProps,
  type A11yOptions,
  type A11yProps,
  createThemedStyles,
  EmptyState,
  factory,
  isWeb,
  onColor,
  resolveRadius,
  resolveSpacing,
  Text,
  useControllableState,
  useDirection,
  useLatestCallback,
  useStyleProps,
  useTheme,
  webProps,
  type PlocksTheme,
} from '@plocks/ui';

import { resolveEventColors } from '../../core/colors';
import {
  addMonths,
  dayKey,
  DEFAULT_WEEKEND_DAYS,
  getMonthWeeks,
  isDayOutOfRange,
  isSameMonth,
  isWeekend,
  resolveFirstDayOfWeek,
  startOfDay,
  startOfMonth,
  toDate,
} from '../../core/dates';
import { normalizeEvents, splitEventByDay } from '../../core/events';
import { formatDayLong, formatFullDate, formatMonthYear, formatWeekdayLong, formatWeekdayShort } from '../../core/format';
import { useScheduleLabels, useScheduleLocale } from '../../core/labels';
import { layoutMonth } from '../../core/rowLayout';
import type { MonthDayContext } from '../MonthView/types';
import { EventListItem } from '../shared/EventListItem';
import { ScheduleHeader } from '../shared/ScheduleHeader';
import { useMonthGridKeyboard } from '../shared/useMonthGridKeyboard';
import { useDateProp, useScheduleDate } from '../shared/useScheduleDate';
import type { MobileMonthViewProps } from './types';

const NO_PROPS: A11yProps = Object.freeze({}) as A11yProps;
const webA11y = (opts: A11yOptions): A11yProps => (isWeb ? a11yProps(opts) : NO_PROPS);
const px = (value: number | 'auto'): number => (typeof value === 'number' ? value : 0);

/** Day circle; the cell around it is at least 44pt tall with its dots. */
const DAY_SIZE = 34;
const DOT_SIZE = 5;

const getStyles = createThemedStyles((theme: PlocksTheme) => {
  const primary = theme.colors.primary[5];
  return StyleSheet.create({
    weekdays: { flexDirection: 'row' },
    weekday: { flex: 1, alignItems: 'center', paddingVertical: px(resolveSpacing(theme, 'xs')) },
    weekdayText: { color: theme.text.muted },
    week: { flexDirection: 'row' },
    cell: { flex: 1, alignItems: 'center', paddingVertical: 2, minHeight: 48 },
    cellDisabled: { opacity: 0.4 },
    day: {
      width: DAY_SIZE,
      height: DAY_SIZE,
      borderRadius: resolveRadius(theme, 'full'),
      alignItems: 'center',
      justifyContent: 'center',
    },
    dayPressed: { backgroundColor: theme.backgrounds.pressed },
    daySelected: { backgroundColor: primary },
    dayToday: { borderWidth: 1.5, borderColor: primary },
    dayText: { color: theme.text.primary },
    dayTextMuted: { color: theme.text.muted },
    dayTextSelected: { color: theme.text.onPrimary ?? onColor(theme, primary) },
    dots: { flexDirection: 'row', gap: 3, height: DOT_SIZE, marginTop: 3 },
    dot: { width: DOT_SIZE, height: DOT_SIZE, borderRadius: DOT_SIZE / 2 },
    agenda: {
      marginTop: px(resolveSpacing(theme, 'sm')),
      borderTopWidth: StyleSheet.hairlineWidth,
      borderTopColor: theme.backgrounds.border,
    },
    agendaTitle: {
      color: theme.text.secondary,
      paddingHorizontal: px(resolveSpacing(theme, 'md')),
      paddingTop: px(resolveSpacing(theme, 'sm')),
      paddingBottom: px(resolveSpacing(theme, 'xs')),
    },
  });
});

/**
 * The phone layout of a month: a compact grid with dots under the days that
 * have events, and the selected day's events listed below.
 */
export const MobileMonthView = factory<{ props: MobileMonthViewProps; ref: View }>((props, ref) => {
  const {
    events,
    date: dateProp,
    defaultDate,
    onDateChange,
    selectedDate: selectedProp,
    defaultSelectedDate,
    onSelectedDateChange,
    locale: localeProp,
    firstDayOfWeek: firstDayProp,
    weekendDays = DEFAULT_WEEKEND_DAYS,
    withWeekendDays = true,
    highlightToday = true,
    minDate: minDateProp,
    maxDate: maxDateProp,
    labels: labelsProp,
    renderEvent,
    onEventPress,
    withHeader = true,
    withAgenda = true,
    maxDots = 3,
    consistentWeeks = true,
    onDayPress,
    renderDay,
    getDayProps,
    style,
    testID,
  } = props;
  const theme = useTheme();
  const styles = getStyles(theme);
  const spacingStyles = useStyleProps(props);
  const { isRTL } = useDirection();
  const labels = useScheduleLabels(labelsProp);
  const locale = useScheduleLocale(localeProp);
  const firstDayOfWeek = resolveFirstDayOfWeek(firstDayProp, locale);
  const [date, setDate] = useScheduleDate({ date: dateProp, defaultDate, onDateChange });
  const minDate = useDateProp(minDateProp);
  const maxDate = useDateProp(maxDateProp);

  const notifySelected = useLatestCallback((timestamp: number) => onSelectedDateChange?.(new Date(timestamp)));
  const [selectedTime, setSelectedTime] = useControllableState<number>({
    value: selectedProp === undefined ? undefined : toDate(selectedProp)?.getTime(),
    defaultValue: () => startOfDay(toDate(defaultSelectedDate) ?? date).getTime(),
    onChange: notifySelected,
  });
  const selectedDay = useMemo(() => startOfDay(new Date(selectedTime)), [selectedTime]);
  const selectedKey = dayKey(selectedDay);

  const monthKey = startOfMonth(date).getTime();
  const weeks = useMemo(
    () => getMonthWeeks(new Date(monthKey), { firstDayOfWeek, withWeekendDays, weekendDays, consistentWeeks }),
    [monthKey, firstDayOfWeek, withWeekendDays, weekendDays, consistentWeeks]
  );
  const normalized = useMemo(() => normalizeEvents(events), [events]);
  // No lanes are drawn here; the row layout is used for its per-day event lists.
  const layout = useMemo(() => layoutMonth(normalized, weeks, { maxLanes: 0 }), [normalized, weeks]);

  const selectedSegments = useMemo(() => {
    const next = new Date(selectedDay);
    next.setDate(next.getDate() + 1);
    return normalized.flatMap((event) => splitEventByDay(event, selectedDay, next).filter((segment) => dayKey(segment.date) === dayKey(selectedDay)));
  }, [normalized, selectedDay]);

  const selectDay = useCallback(
    (day: Date) => {
      if (isDayOutOfRange(day, minDate, maxDate)) return;
      setSelectedTime(startOfDay(day).getTime());
      if (!isSameMonth(day, date)) setDate(day);
      onDayPress?.(day);
    },
    [date, maxDate, minDate, onDayPress, setDate, setSelectedTime]
  );

  const { getCellProps } = useMonthGridKeyboard({
    date,
    setDate,
    weeks,
    minDate,
    maxDate,
    isRTL,
    onActivate: selectDay,
    preferredDay: selectedDay,
  });

  const todayKey = highlightToday ? dayKey(new Date()) : null;
  const previousDisabled = !!minDate && isDayOutOfRange(new Date(monthKey - 1), minDate, null);
  const nextDisabled = !!maxDate && isDayOutOfRange(addMonths(new Date(monthKey), 1), null, maxDate);
  const dotCount = Math.max(0, Math.floor(maxDots));

  return (
    <View ref={ref} style={[spacingStyles, style]} testID={testID}>
      {withHeader ? (
        <ScheduleHeader
          title={formatMonthYear(date, locale)}
          labels={labels}
          onPrevious={() => setDate(addMonths(date, -1))}
          onNext={() => setDate(addMonths(date, 1))}
          onToday={() => {
            const now = new Date();
            setSelectedTime(startOfDay(now).getTime());
            setDate(now);
          }}
          previousDisabled={previousDisabled}
          nextDisabled={nextDisabled}
        />
      ) : null}
      <View {...webA11y({ role: 'grid', label: formatMonthYear(date, locale) })}>
        <View style={styles.weekdays} {...webA11y({ role: 'row' })}>
          {(weeks[0] ?? []).map((day) => (
            <View
              key={day.getDay()}
              style={styles.weekday}
              {...webA11y({ role: 'columnheader', label: formatWeekdayLong(day, locale) })}
            >
              <Text size="xs" fw="medium" style={styles.weekdayText}>
                {formatWeekdayShort(day, locale)}
              </Text>
            </View>
          ))}
        </View>
        {layout.map((row) => (
          <View key={dayKey(row.days[0])} style={styles.week} {...webA11y({ role: 'row' })}>
            {row.days.map((day, index) => {
              const key = dayKey(day);
              const dayEvents = row.dayEvents[index];
              const today = key === todayKey;
              const selected = key === selectedKey;
              const outside = !isSameMonth(day, date);
              const disabled = isDayOutOfRange(day, minDate, maxDate);
              const context: MonthDayContext = {
                today,
                outside,
                weekend: isWeekend(day, weekendDays),
                disabled,
                selected,
                events: dayEvents.map((event) => event.source),
              };
              const cell = getCellProps(day);
              const { style: dayStyle, onFocus: customFocus, ...dayProps } = getDayProps?.(day) ?? {};
              const label =
                dayEvents.length > 0
                  ? `${formatFullDate(day, locale)}, ${labels.eventCount(dayEvents.length)}`
                  : formatFullDate(day, locale);
              const colors: string[] = [];
              for (const event of dayEvents) {
                const color = resolveEventColors(theme, event.color).backgroundColor;
                if (!colors.includes(color)) colors.push(color);
                if (colors.length >= dotCount) break;
              }
              return (
                <Pressable
                  key={key}
                  ref={cell.ref}
                  disabled={disabled}
                  onPress={() => selectDay(day)}
                  {...a11yProps({
                    role: isWeb ? 'gridcell' : 'button',
                    label,
                    selected,
                    current: today && isWeb ? 'date' : undefined,
                    disabled,
                  })}
                  {...webProps({ tabIndex: cell.tabIndex, onKeyDown: cell.onKeyDown })}
                  {...dayProps}
                  onFocus={(event) => {
                    cell.onFocus();
                    customFocus?.(event);
                  }}
                  style={(state) => [
                    styles.cell,
                    disabled && styles.cellDisabled,
                    (typeof dayStyle === 'function' ? dayStyle(state) : dayStyle) as StyleProp<ViewStyle>,
                  ]}
                >
                  {({ pressed }) =>
                    renderDay ? (
                      renderDay(day, context)
                    ) : (
                      <>
                        <View
                          style={[
                            styles.day,
                            today && styles.dayToday,
                            selected ? styles.daySelected : pressed && !disabled ? styles.dayPressed : null,
                          ]}
                        >
                          <Text
                            size="sm"
                            fw={selected || today ? 'semibold' : 'medium'}
                            style={selected ? styles.dayTextSelected : outside || disabled ? styles.dayTextMuted : styles.dayText}
                          >
                            {day.getDate()}
                          </Text>
                        </View>
                        <View style={styles.dots}>
                          {colors.map((color) => (
                            <View key={color} testID="schedule-day-dot" style={[styles.dot, { backgroundColor: color }]} />
                          ))}
                        </View>
                      </>
                    )
                  }
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
      {withAgenda ? (
        <View style={styles.agenda} {...a11yProps({ label: labels.eventsOn(formatFullDate(selectedDay, locale)) })}>
          <Text size="sm" fw="semibold" style={styles.agendaTitle}>
            {formatDayLong(selectedDay, locale)}
          </Text>
          {selectedSegments.length === 0 ? (
            <EmptyState size="sm" title={labels.noEvents} />
          ) : (
            selectedSegments.map((segment) => (
              <EventListItem
                key={segment.event.id}
                event={segment.event}
                segment={segment}
                view="mobile-month"
                locale={locale}
                labels={labels}
                renderEvent={renderEvent}
                onPress={onEventPress}
              />
            ))
          )}
        </View>
      ) : null}
    </View>
  );
}, { displayName: 'MobileMonthView' });
