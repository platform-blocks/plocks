import React, { useCallback, useMemo, useState } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import {
  a11yProps,
  type A11yOptions,
  type A11yProps,
  createThemedStyles,
  factory,
  isWeb,
  onColor,
  resolveRadius,
  resolveSpacing,
  Text,
  useDirection,
  useStyleProps,
  useTheme,
  webProps,
  type PlocksTheme,
} from '@plocks/ui';

import {
  addMonths,
  dayKey,
  DEFAULT_WEEKEND_DAYS,
  getMonthWeeks,
  isDayOutOfRange,
  isSameMonth,
  isWeekend,
  resolveFirstDayOfWeek,
  startOfMonth,
} from '../../core/dates';
import { normalizeEvents } from '../../core/events';
import { formatFullDate, formatMonthYear, formatWeekdayLong, formatWeekdayShort } from '../../core/format';
import { useScheduleLabels, useScheduleLocale, type ScheduleLabels } from '../../core/labels';
import { layoutMonth } from '../../core/rowLayout';
import type { NormalizedEvent, RenderEvent, RowLayout, ScheduleEvent } from '../../core/types';
import { DayEventsDialog } from '../shared/DayEventsDialog';
import { EVENT_BAR_GAP, EVENT_BAR_HEIGHT, EventChip } from '../shared/EventChip';
import { ScheduleHeader } from '../shared/ScheduleHeader';
import { useMonthGridKeyboard, type MonthGridCellProps } from '../shared/useMonthGridKeyboard';
import { useDateProp, useScheduleDate } from '../shared/useScheduleDate';
import type { MonthDayContext, MonthViewProps } from './types';

const NO_PROPS: A11yProps = Object.freeze({}) as A11yProps;
const webA11y = (opts: A11yOptions): A11yProps => (isWeb ? a11yProps(opts) : NO_PROPS);
const px = (value: number | 'auto'): number => (typeof value === 'number' ? value : 0);

/** Height of the day-number strip at the top of a cell. */
const DAY_NUMBER_HEIGHT = 28;
const LANE_HEIGHT = EVENT_BAR_HEIGHT + EVENT_BAR_GAP;

const getStyles = createThemedStyles((theme: PlocksTheme) => {
  const border = theme.backgrounds.border;
  const primary = theme.colors.primary[5];
  // Named so eslint-plugin-react-native can match `styles.x` uses to this sheet.
  const styles = StyleSheet.create({
    grid: {
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: border,
      borderRadius: resolveRadius(theme, 'md'),
      overflow: 'hidden',
    },
    weekdays: { flexDirection: 'row', backgroundColor: theme.backgrounds.subtle },
    weekday: { flex: 1, alignItems: 'center', paddingVertical: px(resolveSpacing(theme, 'xs')) },
    weekdayText: { color: theme.text.secondary },
    week: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: border },
    cells: { flexDirection: 'row', flex: 1 },
    cell: { flex: 1, alignItems: 'flex-end', borderStartWidth: StyleSheet.hairlineWidth, borderStartColor: border },
    cellFirst: { borderStartWidth: 0 },
    cellOutside: { backgroundColor: theme.backgrounds.subtle },
    cellPressed: { backgroundColor: theme.backgrounds.pressed },
    cellDisabled: { opacity: 0.5 },
    dayNumber: {
      height: DAY_NUMBER_HEIGHT - 4,
      minWidth: DAY_NUMBER_HEIGHT - 4,
      margin: 2,
      paddingHorizontal: 4,
      borderRadius: resolveRadius(theme, 'full'),
      alignItems: 'center',
      justifyContent: 'center',
    },
    dayNumberToday: { backgroundColor: primary },
    dayText: { color: theme.text.primary },
    dayTextMuted: { color: theme.text.muted },
    dayTextToday: { color: theme.text.onPrimary ?? onColor(theme, primary) },
    overlay: {
      position: 'absolute',
      top: DAY_NUMBER_HEIGHT,
      start: 0,
      end: 0,
      bottom: 0,
      pointerEvents: 'box-none',
    },
    segment: { position: 'absolute', paddingHorizontal: 2 },
    more: { height: EVENT_BAR_HEIGHT, justifyContent: 'center', paddingHorizontal: 4, borderRadius: resolveRadius(theme, 'sm') },
    morePressed: { backgroundColor: theme.backgrounds.pressed },
    moreText: { color: theme.text.secondary },
  });
  return styles;
});

const percent = (fraction: number) => `${fraction * 100}%` as const;

interface WeekRowProps {
  row: RowLayout;
  monthDate: Date;
  todayKey: string | null;
  maxLanes: number;
  locale: string;
  labels: ScheduleLabels;
  weekendDays: readonly number[];
  minDate: Date | null;
  maxDate: Date | null;
  renderEvent?: RenderEvent;
  onEventPress?: (event: ScheduleEvent) => void;
  onDayPress: (day: Date) => void;
  onMorePress: (day: Date, events: NormalizedEvent[]) => void;
  renderDay?: MonthViewProps['renderDay'];
  getDayProps?: MonthViewProps['getDayProps'];
  getCellProps: (day: Date) => MonthGridCellProps;
}

function WeekRow({
  row,
  monthDate,
  todayKey,
  maxLanes,
  locale,
  labels,
  weekendDays,
  minDate,
  maxDate,
  renderEvent,
  onEventPress,
  onDayPress,
  onMorePress,
  renderDay,
  getDayProps,
  getCellProps,
}: WeekRowProps) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const columns = row.days.length;
  const minHeight = DAY_NUMBER_HEIGHT + (maxLanes + 1) * LANE_HEIGHT + 2;

  return (
    <View style={[styles.week, { minHeight }]}>
      <View style={styles.cells} {...webA11y({ role: 'row' })}>
        {row.days.map((day, index) => {
          const key = dayKey(day);
          const today = key === todayKey;
          const outside = !isSameMonth(day, monthDate);
          const disabled = isDayOutOfRange(day, minDate, maxDate);
          const count = row.dayEvents[index].length;
          const context: MonthDayContext = {
            today,
            outside,
            weekend: isWeekend(day, weekendDays),
            disabled,
            selected: false,
            events: row.dayEvents[index].map((event) => event.source),
          };
          const cell = getCellProps(day);
          const { style: dayStyle, onFocus: customFocus, ...dayProps } = getDayProps?.(day) ?? {};
          const label = count > 0 ? `${formatFullDate(day, locale)}, ${labels.eventCount(count)}` : formatFullDate(day, locale);
          return (
            <Pressable
              key={key}
              ref={cell.ref}
              disabled={disabled}
              onPress={() => onDayPress(day)}
              {...a11yProps({
                role: isWeb ? 'gridcell' : 'button',
                label,
                current: today ? 'date' : undefined,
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
                index === 0 && styles.cellFirst,
                outside && styles.cellOutside,
                state.pressed && !disabled && styles.cellPressed,
                disabled && styles.cellDisabled,
                (typeof dayStyle === 'function' ? dayStyle(state) : dayStyle) as StyleProp<ViewStyle>,
              ]}
            >
              {renderDay ? (
                renderDay(day, context)
              ) : (
                <View style={[styles.dayNumber, today && styles.dayNumberToday]}>
                  <Text
                    size="xs"
                    fw={today ? 'semibold' : 'medium'}
                    style={today ? styles.dayTextToday : outside || disabled ? styles.dayTextMuted : styles.dayText}
                  >
                    {day.getDate()}
                  </Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>
      <View style={styles.overlay}>
        {row.segments.map((segment) => (
          <View
            key={`${segment.event.id}`}
            style={[
              styles.segment,
              {
                start: percent(segment.startIndex / columns),
                width: percent(segment.span / columns),
                top: segment.lane * LANE_HEIGHT,
              },
            ]}
          >
            <EventChip
              event={segment.event}
              variant="bar"
              view="month"
              locale={locale}
              labels={labels}
              startsBefore={segment.startsBefore}
              continuesAfter={segment.continuesAfter}
              renderEvent={renderEvent}
              onPress={onEventPress}
            />
          </View>
        ))}
        {row.overflow.map((hidden, index) =>
          hidden > 0 ? (
            <View
              key={`more-${dayKey(row.days[index])}`}
              style={[
                styles.segment,
                { start: percent(index / columns), width: percent(1 / columns), top: maxLanes * LANE_HEIGHT },
              ]}
            >
              <Pressable
                onPress={() => onMorePress(row.days[index], row.dayEvents[index])}
                {...a11yProps({
                  role: 'button',
                  label: labels.moreLabel(hidden, formatFullDate(row.days[index], locale)),
                  hasPopup: 'dialog',
                })}
                style={({ pressed }) => [styles.more, pressed && styles.morePressed]}
              >
                <Text size="xs" fw="medium" numberOfLines={1} style={styles.moreText}>
                  {labels.more(hidden)}
                </Text>
              </Pressable>
            </View>
          ) : null
        )}
      </View>
    </View>
  );
}

/**
 * A month grid with event bars: multi-day events span cells, and what does not
 * fit collapses into "+N more". Web: a `grid` with one tab stop — arrow keys
 * move by day and week, Home / End by week, PageUp / PageDown by month.
 */
export const MonthView = factory<{ props: MonthViewProps; ref: View }>((props, ref) => {
  const {
    events,
    date: dateProp,
    defaultDate,
    onDateChange,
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
    maxEventsPerDay = 3,
    consistentWeeks = false,
    onDayPress,
    onMorePress,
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
  const maxLanes = Math.max(0, Math.floor(maxEventsPerDay));

  const monthKey = startOfMonth(date).getTime();
  const weeks = useMemo(
    () => getMonthWeeks(new Date(monthKey), { firstDayOfWeek, withWeekendDays, weekendDays, consistentWeeks }),
    [monthKey, firstDayOfWeek, withWeekendDays, weekendDays, consistentWeeks]
  );
  const normalized = useMemo(() => normalizeEvents(events), [events]);
  const layout = useMemo(() => layoutMonth(normalized, weeks, { maxLanes }), [normalized, weeks, maxLanes]);

  const [overflowDay, setOverflowDay] = useState<Date | null>(null);
  const overflowEvents = useMemo(() => {
    if (!overflowDay) return [];
    const key = dayKey(overflowDay);
    for (const row of layout) {
      const index = row.days.findIndex((day) => dayKey(day) === key);
      if (index !== -1) return row.dayEvents[index];
    }
    return [];
  }, [layout, overflowDay]);

  const handleDayPress = useCallback((day: Date) => onDayPress?.(day), [onDayPress]);
  const handleMorePress = useCallback(
    (day: Date, dayEvents: NormalizedEvent[]) => {
      if (onMorePress) onMorePress(day, dayEvents.map((event) => event.source));
      else setOverflowDay(day);
    },
    [onMorePress]
  );
  const closeOverflow = useCallback(() => setOverflowDay(null), []);

  const { getCellProps } = useMonthGridKeyboard({
    date,
    setDate,
    weeks,
    minDate,
    maxDate,
    isRTL,
    onActivate: handleDayPress,
  });

  const todayKey = highlightToday ? dayKey(new Date()) : null;
  const previousDisabled = !!minDate && isDayOutOfRange(new Date(monthKey - 1), minDate, null);
  const nextDisabled = !!maxDate && isDayOutOfRange(addMonths(new Date(monthKey), 1), null, maxDate);

  return (
    <View ref={ref} style={[spacingStyles, style]} testID={testID}>
      {withHeader ? (
        <ScheduleHeader
          title={formatMonthYear(date, locale)}
          labels={labels}
          onPrevious={() => setDate(addMonths(date, -1))}
          onNext={() => setDate(addMonths(date, 1))}
          onToday={() => setDate(new Date())}
          previousDisabled={previousDisabled}
          nextDisabled={nextDisabled}
        />
      ) : null}
      <View style={styles.grid} {...webA11y({ role: 'grid', label: formatMonthYear(date, locale) })}>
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
          <WeekRow
            key={dayKey(row.days[0])}
            row={row}
            monthDate={date}
            todayKey={todayKey}
            maxLanes={maxLanes}
            locale={locale}
            labels={labels}
            weekendDays={weekendDays}
            minDate={minDate}
            maxDate={maxDate}
            renderEvent={renderEvent}
            onEventPress={onEventPress}
            onDayPress={handleDayPress}
            onMorePress={handleMorePress}
            renderDay={renderDay}
            getDayProps={getDayProps}
            getCellProps={getCellProps}
          />
        ))}
      </View>
      <DayEventsDialog
        day={overflowDay}
        events={overflowEvents}
        locale={locale}
        labels={labels}
        renderEvent={renderEvent}
        onEventPress={onEventPress}
        onClose={closeOverflow}
      />
    </View>
  );
}, { displayName: 'MonthView' });
