import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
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
  useElementSize,
  useLatestCallback,
  useStyleProps,
  useTheme,
  useViewport,
  webProps,
  type KeyboardEventLike,
  type PlocksTheme,
} from '@plocks/ui';

import {
  addMonths,
  dayKey,
  DEFAULT_WEEKEND_DAYS,
  getWeekDays,
  isDayOutOfRange,
  resolveFirstDayOfWeek,
  startOfDay,
  toDate,
} from '../../core/dates';
import { normalizeEvents } from '../../core/events';
import {
  formatFullDate,
  formatMonthLong,
  formatMonthYear,
  formatWeekdayLong,
  formatWeekdayNarrow,
  formatYear,
} from '../../core/format';
import { useScheduleLabels, useScheduleLocale, type ScheduleLabels } from '../../core/labels';
import { countEventsByDay, getYearColumns, getYearMonths, getYearRange, type YearMonth } from '../../core/year';
import { ScheduleHeader } from '../shared/ScheduleHeader';
import { useMonthGridKeyboard } from '../shared/useMonthGridKeyboard';
import { useDateProp, useScheduleDate } from '../shared/useScheduleDate';
import type { YearViewProps } from './types';

const NO_PROPS: A11yProps = Object.freeze({}) as A11yProps;
const webA11y = (opts: A11yOptions): A11yProps => (isWeb ? a11yProps(opts) : NO_PROPS);
const px = (value: number | 'auto'): number => (typeof value === 'number' ? value : 0);
const percent = (fraction: number) => `${fraction * 100}%` as const;

const DAY_SIZE = 26;
const DOT_SIZE = 4;
/** Gap between months; half of it pads each side of a month. */
const MONTH_GAP = 16;

const getStyles = createThemedStyles((theme: PlocksTheme) => {
  const primary = theme.colors.primary[5];
  // Named so eslint-plugin-react-native can match `styles.x` uses to this sheet.
  const styles = StyleSheet.create({
    // The months pad themselves; the negative margin lines the outer ones up with the header.
    clip: { overflow: 'hidden' },
    months: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -MONTH_GAP / 2 },
    month: { padding: MONTH_GAP / 2 },
    title: {
      alignSelf: 'flex-start',
      paddingVertical: 2,
      paddingHorizontal: px(resolveSpacing(theme, 'xs')),
      marginBottom: 2,
      borderRadius: resolveRadius(theme, 'sm'),
    },
    titlePressed: { backgroundColor: theme.backgrounds.pressed },
    titleText: { color: theme.text.primary },
    row: { flexDirection: 'row' },
    weekday: { flex: 1, alignItems: 'center', paddingVertical: 2 },
    weekdayText: { color: theme.text.muted },
    cell: { flex: 1, alignItems: 'center', paddingVertical: 1, minHeight: DAY_SIZE + DOT_SIZE + 4 },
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
    dot: { width: DOT_SIZE, height: DOT_SIZE, borderRadius: DOT_SIZE / 2, marginTop: 1, backgroundColor: primary },
  });
  return styles;
});

type Styles = ReturnType<typeof getStyles>;

interface MiniMonthProps {
  data: YearMonth;
  /** One day per shown weekday column, in display order. */
  weekdays: ReadonlyArray<Date>;
  counts: ReadonlyMap<string, number>;
  /** Keys of today, the selected day and the tab stop — each `null` unless it is in this month. */
  todayKey: string | null;
  selectedKey: string | null;
  activeKey: string | null;
  width: `${number}%`;
  locale: string;
  labels: ScheduleLabels;
  minDate: Date | null;
  maxDate: Date | null;
  styles: Styles;
  register: (key: string, node: View | null) => void;
  onKeyDown: (event: KeyboardEventLike, day: Date) => void;
  onFocus: (day: Date) => void;
  onDatePress: (day: Date) => void;
  onMonthPress?: (month: Date) => void;
}

/** One month of the year. Memoized: a press or a focus move re-renders only the months it touches. */
const MiniMonth = React.memo(function MiniMonth({
  data,
  weekdays,
  counts,
  todayKey,
  selectedKey,
  activeKey,
  width,
  locale,
  labels,
  minDate,
  maxDate,
  styles,
  register,
  onKeyDown,
  onFocus,
  onDatePress,
  onMonthPress,
}: MiniMonthProps) {
  const { month, weeks, offsets } = data;
  const columns = weekdays.length;
  const name = formatMonthLong(month, locale);
  const fullName = formatMonthYear(month, locale);
  const title = (
    <Text size="sm" fw="semibold" style={styles.titleText}>
      {name}
    </Text>
  );

  return (
    <View style={[styles.month, { width }]} testID={`schedule-year-month-${month.getMonth() + 1}`}>
      {onMonthPress ? (
        <Pressable
          onPress={() => onMonthPress(month)}
          {...a11yProps({ role: 'button', label: fullName })}
          style={({ pressed }) => [styles.title, pressed && styles.titlePressed]}
        >
          {title}
        </Pressable>
      ) : (
        <View style={styles.title} {...a11yProps({ role: 'heading', level: 3, label: fullName, accessible: true })}>
          {title}
        </View>
      )}
      <View {...webA11y({ role: 'grid', label: fullName })}>
        <View style={styles.row} {...webA11y({ role: 'row' })}>
          {weekdays.map((day) => (
            <View
              key={day.getDay()}
              style={styles.weekday}
              {...webA11y({ role: 'columnheader', label: formatWeekdayLong(day, locale) })}
            >
              <Text size="xs" style={styles.weekdayText}>
                {formatWeekdayNarrow(day, locale)}
              </Text>
            </View>
          ))}
        </View>
        {weeks.map((week, row) => {
          const before = offsets[row];
          const after = columns - before - week.length;
          return (
            <View key={dayKey(week[0])} style={styles.row} {...webA11y({ role: 'row' })}>
              {before > 0 ? <View style={{ flex: before }} {...webA11y({ hidden: true })} /> : null}
              {week.map((day) => {
                const key = dayKey(day);
                const count = counts.get(key) ?? 0;
                const today = key === todayKey;
                const selected = key === selectedKey;
                const disabled = isDayOutOfRange(day, minDate, maxDate);
                const date = formatFullDate(day, locale);
                return (
                  <Pressable
                    key={key}
                    ref={(node) => register(key, node)}
                    disabled={disabled}
                    onPress={() => onDatePress(day)}
                    onFocus={() => onFocus(day)}
                    {...a11yProps({
                      role: isWeb ? 'gridcell' : 'button',
                      label: count > 0 ? `${date}, ${labels.eventCount(count)}` : date,
                      selected,
                      current: today && isWeb ? 'date' : undefined,
                      disabled,
                    })}
                    {...webProps({ tabIndex: key === activeKey ? 0 : -1, onKeyDown: (event) => onKeyDown(event, day) })}
                    style={[styles.cell, disabled && styles.cellDisabled]}
                  >
                    {({ pressed }) => (
                      <>
                        <View
                          style={[
                            styles.day,
                            today && styles.dayToday,
                            selected ? styles.daySelected : pressed && !disabled ? styles.dayPressed : null,
                          ]}
                        >
                          <Text
                            size="xs"
                            fw={selected || today ? 'semibold' : 'normal'}
                            style={selected ? styles.dayTextSelected : disabled ? styles.dayTextMuted : styles.dayText}
                          >
                            {day.getDate()}
                          </Text>
                        </View>
                        {count > 0 ? <View testID="schedule-year-dot" style={styles.dot} /> : null}
                      </>
                    )}
                  </Pressable>
                );
              })}
              {after > 0 ? <View style={{ flex: after }} {...webA11y({ hidden: true })} /> : null}
            </View>
          );
        })}
      </View>
    </View>
  );
});

/**
 * A year as twelve mini months. Days with events carry a dot (and their event
 * count in the accessible name); today and the selected day are marked. The
 * months flow in 4, 3, 2 or 1 columns depending on the width the view is given.
 * Web: one tab stop for the whole year — arrow keys move by day and week
 * across months, Home / End by week, PageUp / PageDown by month.
 */
export const YearView = factory<{ props: YearViewProps; ref: View }>((props, ref) => {
  const {
    events,
    date: dateProp,
    defaultDate,
    onDateChange,
    selectedDate: selectedProp,
    locale: localeProp,
    firstDayOfWeek: firstDayProp,
    weekendDays = DEFAULT_WEEKEND_DAYS,
    withWeekendDays = true,
    highlightToday = true,
    minDate: minDateProp,
    maxDate: maxDateProp,
    labels: labelsProp,
    withHeader = true,
    columns: columnsProp,
    monthMinWidth = 220,
    onDatePress,
    onMonthPress,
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
  const year = date.getFullYear();

  const months = useMemo(
    () => getYearMonths(year, { firstDayOfWeek, withWeekendDays, weekendDays }),
    [year, firstDayOfWeek, withWeekendDays, weekendDays]
  );
  const weeks = useMemo(() => months.flatMap((month) => month.weeks), [months]);
  const weekdays = useMemo(
    () => getWeekDays(new Date(year, 0, 1), { firstDayOfWeek, withWeekendDays, weekendDays }),
    [year, firstDayOfWeek, withWeekendDays, weekendDays]
  );
  const normalized = useMemo(() => normalizeEvents(events), [events]);
  // The whole year is indexed once; a month only looks its days up.
  const counts = useMemo(() => {
    const range = getYearRange(new Date(year, 0, 1));
    return countEventsByDay(normalized, range.start, range.end);
  }, [normalized, year]);

  const selected = selectedProp === undefined ? date : toDate(selectedProp);
  const selectedKey = selected ? dayKey(selected) : null;
  const selectedMonth = selected && selected.getFullYear() === year ? selected.getMonth() : -1;
  const now = new Date();
  const todayKey = highlightToday ? dayKey(now) : null;
  const todayMonth = highlightToday && now.getFullYear() === year ? now.getMonth() : -1;

  const pressDate = useLatestCallback((day: Date) => {
    if (isDayOutOfRange(day, minDate, maxDate)) return;
    setDate(startOfDay(day));
    onDatePress?.(day);
  });
  const pressMonth = useLatestCallback((month: Date) => onMonthPress?.(month));

  const { activeKey, register, onKeyDown, onFocus } = useMonthGridKeyboard({
    date,
    setDate,
    weeks,
    minDate,
    maxDate,
    isRTL,
    onActivate: pressDate,
    preferredDay: selected,
    period: 'year',
  });
  const activeMonth = Number(activeKey.slice(5, 7)) - 1;

  // Before the first layout event the viewport stands in for the view's own width.
  const size = useElementSize();
  const viewport = useViewport();
  const columns = columnsProp ?? getYearColumns(size.measured ? size.width : viewport.width, { monthMinWidth, gap: MONTH_GAP });
  const monthWidth = percent(1 / columns);

  const yearStart = new Date(year, 0, 1);
  const previousDisabled = !!minDate && isDayOutOfRange(new Date(year, 0, 0), minDate, null);
  const nextDisabled = !!maxDate && isDayOutOfRange(new Date(year + 1, 0, 1), null, maxDate);

  return (
    <View ref={ref} style={[spacingStyles, style]} testID={testID} onLayout={size.onLayout}>
      {withHeader ? (
        <ScheduleHeader
          title={formatYear(yearStart, locale)}
          labels={labels}
          onPrevious={() => setDate(addMonths(date, -12))}
          onNext={() => setDate(addMonths(date, 12))}
          onToday={() => setDate(new Date())}
          previousDisabled={previousDisabled}
          nextDisabled={nextDisabled}
        />
      ) : null}
      <View style={styles.clip}>
        <View style={styles.months} testID="schedule-year-months">
        {months.map((data, index) => (
          <MiniMonth
            key={index}
            data={data}
            weekdays={weekdays}
            counts={counts}
            todayKey={index === todayMonth ? todayKey : null}
            selectedKey={index === selectedMonth ? selectedKey : null}
            activeKey={index === activeMonth ? activeKey : null}
            width={monthWidth}
            locale={locale}
            labels={labels}
            minDate={minDate}
            maxDate={maxDate}
            styles={styles}
            register={register}
            onKeyDown={onKeyDown}
            onFocus={onFocus}
            onDatePress={pressDate}
            onMonthPress={onMonthPress ? pressMonth : undefined}
          />
        ))}
        </View>
      </View>
    </View>
  );
}, { displayName: 'YearView' });
