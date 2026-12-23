import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import {
  a11yProps,
  consumeEvent,
  createThemedStyles,
  focusNode,
  isWeb,
  onColor,
  readKey,
  resolveRadius,
  resolveSpacing,
  Text,
  useDirection,
  useTheme,
  webProps,
  withAlpha,
  type KeyboardEventLike,
  type PlocksTheme,
} from '@plocks/ui';

import { dateAtMinutes, dayKey, DEFAULT_WEEKEND_DAYS, getSlots, minutesOfDay, parseTime } from '../../core/dates';
import { normalizeEvents } from '../../core/events';
import { formatFullDate, formatSlotTime, formatTime, formatWeekdayShort } from '../../core/format';
import type { ScheduleLabels } from '../../core/labels';
import { groupEventsByResource, type ResourceEntry } from '../../core/resources';
import {
  getClosedSpans,
  getInitialScrollOffset,
  layoutResourceTimeGrid,
  layoutTimeGrid,
  minutesToOffset,
} from '../../core/timeGrid';
import type {
  BusinessHours,
  PositionedSegment,
  RenderEvent,
  ResourceId,
  ScheduleEvent,
  ScheduleResource,
  ScheduleSlot,
} from '../../core/types';
import { resolveEventColors } from '../../core/colors';
import { EVENT_BAR_GAP, EVENT_BAR_HEIGHT, EventChip } from '../shared/EventChip';
import {
  DraggableTimeGridEvent,
  MIN_EVENT_HEIGHT,
  StaticTimeGridEvent,
  type TimeGridGeometry,
} from './TimeGridEvent';
import type { TimeGridViewProps } from './types';

const px = (value: number | 'auto'): number => (typeof value === 'number' ? value : 0);
const percent = (fraction: number) => `${fraction * 100}%` as const;

const GUTTER_WIDTH = 56;
/** Room above the first slot, so its time label is not clipped. */
const GRID_PADDING = 8;
const LANE_HEIGHT = EVENT_BAR_HEIGHT + EVENT_BAR_GAP;
const DAY_NUMBER_SIZE = 28;
/** How often the current-time line is refreshed. */
const NOW_INTERVAL = 30_000;

const getStyles = createThemedStyles((theme: PlocksTheme) => {
  const border = theme.backgrounds.border;
  const primary = theme.colors.primary[5];
  const now = theme.colors.error[5];
  // Named so eslint-plugin-react-native can match `styles.x` uses to this sheet.
  const styles = StyleSheet.create({
    // Fills its container even in a centering parent; the horizontal axis would otherwise set the width.
    root: { alignSelf: 'stretch', flexShrink: 1, minHeight: 0, minWidth: 0 },
    frame: {
      flexShrink: 1,
      minHeight: 0,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: border,
      borderRadius: resolveRadius(theme, 'md'),
      overflow: 'hidden',
    },
    head: { flexDirection: 'row', borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: border },
    gutter: { width: GUTTER_WIDTH },
    gutterHead: { justifyContent: 'flex-end', alignItems: 'flex-end', paddingEnd: px(resolveSpacing(theme, 'xs')), paddingBottom: 4 },
    gutterText: { color: theme.text.muted },
    fill: { flex: 1 },
    grow: { flexGrow: 1 },
    row: { flexDirection: 'row' },
    dayHeader: {
      flex: 1,
      alignItems: 'center',
      paddingVertical: px(resolveSpacing(theme, 'xs')),
      borderStartWidth: StyleSheet.hairlineWidth,
      borderStartColor: border,
    },
    dayHeaderPressed: { backgroundColor: theme.backgrounds.pressed },
    weekday: { color: theme.text.secondary },
    dayNumber: {
      minWidth: DAY_NUMBER_SIZE,
      height: DAY_NUMBER_SIZE,
      paddingHorizontal: 4,
      borderRadius: resolveRadius(theme, 'full'),
      alignItems: 'center',
      justifyContent: 'center',
    },
    dayNumberToday: { backgroundColor: primary },
    dayText: { color: theme.text.primary },
    dayTextToday: { color: theme.text.onPrimary ?? onColor(theme, primary) },
    resourceHeader: {
      flex: 1,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 6,
      paddingVertical: px(resolveSpacing(theme, 'sm')),
      paddingHorizontal: px(resolveSpacing(theme, 'xs')),
      borderStartWidth: StyleSheet.hairlineWidth,
      borderStartColor: border,
    },
    resourceSwatch: { width: 8, height: 8, borderRadius: 4 },
    resourceTitle: { color: theme.text.primary, flexShrink: 1 },
    allDay: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: border },
    allDayCell: { flex: 1, borderStartWidth: StyleSheet.hairlineWidth, borderStartColor: border },
    allDaySegment: { position: 'absolute', paddingHorizontal: 2 },
    body: { flexDirection: 'row', paddingTop: GRID_PADDING },
    slotLabel: { position: 'absolute', end: px(resolveSpacing(theme, 'xs')) },
    column: { flex: 1, borderStartWidth: StyleSheet.hairlineWidth, borderStartColor: border },
    columnRaised: { zIndex: 2 },
    slot: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: border },
    slotMinor: { borderTopColor: withAlpha(theme.text.muted, 0.18) },
    slotPressed: { backgroundColor: theme.backgrounds.pressed },
    closed: { position: 'absolute', start: 0, end: 0, backgroundColor: theme.backgrounds.subtle, pointerEvents: 'none' },
    now: { position: 'absolute', start: 0, end: 0, height: 2, marginTop: -1, backgroundColor: now, zIndex: 5, pointerEvents: 'none' },
    nowDot: { position: 'absolute', start: -4, top: -3, width: 8, height: 8, borderRadius: 4, backgroundColor: now },
  });
  return styles;
});

type Styles = ReturnType<typeof getStyles>;

/** The current time, refreshed while `enabled`. */
export function useNow(enabled: boolean): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (!enabled) return undefined;
    const id = setInterval(() => setNow(new Date()), NOW_INTERVAL);
    return () => clearInterval(id);
  }, [enabled]);
  return now;
}

interface DayColumnProps {
  day: Date;
  /** Index of the column: a day, or a resource in resource mode. */
  dayIndex: number;
  days: ReadonlyArray<Date>;
  columnCount: number;
  /** Resource mode: the column's resource, its title, and the resource of every column. */
  resource?: ResourceEntry;
  resourceTitle?: string;
  resourceIds?: ReadonlyArray<ResourceId | null>;
  segments: PositionedSegment[];
  slots: number[];
  geometry: TimeGridGeometry;
  labelInterval: number;
  minWidth: number;
  styles: Styles;
  businessHours?: BusinessHours | BusinessHours[];
  weekendDays: readonly number[];
  /** Minutes of the current time when this is today's column and the line is shown. */
  nowMinutes: number | null;
  raised: boolean;
  view: 'day' | 'week' | 'resource-day';
  locale: string;
  labels: ScheduleLabels;
  isRTL: boolean;
  renderEvent?: RenderEvent;
  onEventPress?: (event: ScheduleEvent) => void;
  onSlotPress?: (slot: ScheduleSlot) => void;
  onSlotKeyDown: (event: KeyboardEventLike, dayIndex: number, slotIndex: number) => void;
  slotNodes: React.MutableRefObject<Map<string, View>>;
  draggable: boolean;
  resizable: boolean;
  columnWidth: React.MutableRefObject<number>;
  onEventDrop?: TimeGridViewProps['onEventDrop'];
  onEventResize?: TimeGridViewProps['onEventResize'];
  onDragActiveChange: (dayIndex: number, active: boolean) => void;
}

const DayColumn = React.memo(function DayColumn({
  day,
  dayIndex,
  days,
  columnCount,
  resource,
  resourceTitle,
  resourceIds,
  segments,
  slots,
  geometry,
  labelInterval,
  minWidth,
  styles,
  businessHours,
  weekendDays,
  nowMinutes,
  raised,
  view,
  locale,
  labels,
  isRTL,
  renderEvent,
  onEventPress,
  onSlotPress,
  onSlotKeyDown,
  slotNodes,
  draggable,
  resizable,
  columnWidth,
  onEventDrop,
  onEventResize,
  onDragActiveChange,
}: DayColumnProps) {
  const { minTime, maxTime, slotDuration, slotHeight } = geometry;
  const closed = useMemo(
    () => getClosedSpans(businessHours, day, minTime, maxTime, weekendDays),
    [businessHours, day, minTime, maxTime, weekendDays]
  );
  const dateLabel = formatFullDate(day, locale);
  const Event = draggable || resizable ? DraggableTimeGridEvent : StaticTimeGridEvent;

  return (
    <View
      style={[styles.column, { minWidth, height: slots.length * slotHeight }, raised && styles.columnRaised]}
      {...a11yProps({
        role: 'group',
        label: resource ? `${resourceTitle}, ${labels.eventsOn(dateLabel)}` : labels.eventsOn(dateLabel),
      })}
      testID={resource ? `schedule-resource-column-${resource.id ?? 'unassigned'}` : `schedule-day-column-${dayKey(day)}`}
    >
      {closed.map(([start, end]) => (
        <View
          key={start}
          testID="schedule-closed-hours"
          style={[
            styles.closed,
            {
              top: minutesToOffset(start, minTime, slotDuration, slotHeight),
              height: minutesToOffset(end, minTime, slotDuration, slotHeight) - minutesToOffset(start, minTime, slotDuration, slotHeight),
            },
          ]}
        />
      ))}
      {slots.map((slot, slotIndex) => {
        const major = (slot - minTime) % labelInterval === 0;
        const style = [styles.slot, !major && styles.slotMinor, { height: slotHeight }];
        if (!onSlotPress) return <View key={slot} style={style} />;
        const start = dateAtMinutes(day, slot);
        return (
          <Pressable
            key={slot}
            ref={(node) => {
              const key = `${dayIndex}:${slotIndex}`;
              if (node) slotNodes.current.set(key, node);
              else slotNodes.current.delete(key);
            }}
            onPress={() => {
              const pressed: ScheduleSlot = {
                start,
                end: dateAtMinutes(day, Math.min(slot + slotDuration, maxTime)),
                date: dateAtMinutes(day, 0),
              };
              if (resource) pressed.resourceId = resource.id;
              onSlotPress(pressed);
            }}
            {...a11yProps({
              role: 'button',
              label: resource
                ? labels.resourceSlot(resourceTitle ?? '', dateLabel, formatTime(start, locale))
                : labels.slot(dateLabel, formatTime(start, locale)),
            })}
            {...webProps({
              tabIndex: dayIndex === 0 && slotIndex === 0 ? 0 : -1,
              onKeyDown: (event) => onSlotKeyDown(event, dayIndex, slotIndex),
            })}
            style={({ pressed }) => [...style, pressed && styles.slotPressed]}
          />
        );
      })}
      {segments.map((segment) => (
        <Event
          key={`${segment.event.id}`}
          segment={segment}
          geometry={geometry}
          days={days}
          dayIndex={dayIndex}
          columnCount={columnCount}
          resourceIds={resourceIds}
          view={view}
          locale={locale}
          labels={labels}
          isRTL={isRTL}
          renderEvent={renderEvent}
          onEventPress={onEventPress}
          draggable={draggable}
          resizable={resizable}
          columnWidth={columnWidth}
          onEventDrop={onEventDrop}
          onEventResize={onEventResize}
          onDragActiveChange={onDragActiveChange}
        />
      ))}
      {nowMinutes !== null ? (
        <View
          testID="schedule-now-indicator"
          {...a11yProps({ label: labels.currentTime(formatTime(dateAtMinutes(day, nowMinutes), locale)) })}
          style={[styles.now, { top: minutesToOffset(nowMinutes, minTime, slotDuration, slotHeight) }]}
        >
          <View style={styles.nowDot} />
        </View>
      ) : null}
    </View>
  );
});

export interface TimeGridProps
  extends Omit<TimeGridViewProps, 'date' | 'defaultDate' | 'onDateChange' | 'labels' | 'locale' | 'withHeader' | 'style' | 'testID'> {
  /** The day columns, in display order. In resource mode only the first day is shown. */
  days: ReadonlyArray<Date>;
  view: 'day' | 'week' | 'resource-day';
  /**
   * Resource mode: one column per resource, all on `days[0]`. A horizontal
   * drag then moves an event to another resource.
   */
  resources?: ReadonlyArray<ScheduleResource>;
  /** Resource mode: add a last column for the events of no listed resource. */
  withUnassigned?: boolean;
  locale: string;
  labels: ScheduleLabels;
  /** Narrowest a day column gets before the grid scrolls sideways. */
  dayColumnMinWidth: number;
  /** Rendered above the grid (the view's header). */
  header?: React.ReactNode;
  rootRef?: React.Ref<View>;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** The vertical time grid behind `DayView` and `WeekView`. */
export function TimeGrid({
  days,
  view,
  locale,
  labels,
  dayColumnMinWidth,
  resources,
  withUnassigned = false,
  header,
  rootRef,
  style,
  testID,
  events,
  weekendDays = DEFAULT_WEEKEND_DAYS,
  highlightToday = true,
  renderEvent,
  onEventPress,
  slotDuration: slotDurationProp = 30,
  slotLabelInterval = 60,
  slotHeight: slotHeightProp = 24,
  minTime: minTimeProp,
  maxTime: maxTimeProp,
  businessHours,
  withAllDayRow = true,
  withCurrentTimeIndicator = true,
  scrollToCurrentTime = true,
  initialScrollTime,
  onSlotPress,
  onDayPress,
  withEventsDragAndDrop = false,
  withEventResize = false,
  onEventDrop,
  onEventResize,
}: TimeGridProps) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { isRTL } = useDirection();

  const slotDuration = slotDurationProp > 0 ? slotDurationProp : 30;
  const slotHeight = slotHeightProp > 0 ? slotHeightProp : 24;
  const minTime = parseTime(minTimeProp, 0);
  const maxTime = Math.max(minTime + slotDuration, parseTime(maxTimeProp, 1440));
  const labelInterval = Math.max(slotDuration, slotLabelInterval);

  const geometry = useMemo<TimeGridGeometry>(
    () => ({ minTime, maxTime, slotDuration, slotHeight }),
    [minTime, maxTime, slotDuration, slotHeight]
  );
  const slots = useMemo(() => getSlots(minTime, maxTime, slotDuration), [minTime, maxTime, slotDuration]);
  const normalized = useMemo(() => normalizeEvents(events), [events]);
  const groups = useMemo(
    () => (resources ? groupEventsByResource(normalized, resources, { withUnassigned }) : null),
    [normalized, resources, withUnassigned]
  );
  const resourceIds = useMemo(() => groups?.entries.map((entry) => entry.id), [groups]);
  const firstDay = days[0];
  const layout = useMemo(() => {
    const options = { minTime, maxTime, minDuration: (MIN_EVENT_HEIGHT / slotHeight) * slotDuration };
    if (groups) {
      const result = firstDay
        ? layoutResourceTimeGrid(groups.events, firstDay, options)
        : { columns: [], allDay: [], laneCount: 0 };
      return { columns: result.columns, allDay: result.allDay, laneCount: result.laneCount };
    }
    const result = layoutTimeGrid(normalized, days, options);
    return { columns: result.columns, allDay: result.allDay.segments, laneCount: result.allDay.laneCount };
  }, [groups, firstDay, normalized, days, minTime, maxTime, slotHeight, slotDuration]);
  /** The columns: the resources of one day, or the days. */
  const columnList = useMemo(
    () =>
      groups
        ? firstDay
          ? groups.entries.map((entry) => ({ key: entry.key, day: firstDay, entry: entry as ResourceEntry | undefined }))
          : []
        : days.map((day) => ({ key: dayKey(day), day, entry: undefined as ResourceEntry | undefined })),
    [groups, firstDay, days]
  );

  const now = useNow(withCurrentTimeIndicator || highlightToday);
  const todayKey = dayKey(now);
  const nowMinutes = minutesOfDay(now);
  const showNow = withCurrentTimeIndicator && nowMinutes >= minTime && nowMinutes <= maxTime;

  // Where the grid opens. Computed once: later renders must not move the user's scroll position.
  const [initialOffset] = useState(() =>
    getInitialScrollOffset({
      now: new Date(),
      days,
      minTime,
      maxTime,
      slotDuration,
      slotHeight,
      scrollToCurrentTime,
      initialScrollTime: initialScrollTime === undefined ? undefined : parseTime(initialScrollTime, 0),
      businessHours,
      weekendDays,
    })
  );
  const initialContentOffset = useMemo(() => ({ x: 0, y: initialOffset }), [initialOffset]);
  const bodyScroll = useRef<ScrollView>(null);
  const headScroll = useRef<ScrollView>(null);
  useEffect(() => {
    // `contentOffset` covers native; react-native-web needs the imperative call.
    if (initialOffset > 0) bodyScroll.current?.scrollTo?.({ y: initialOffset, animated: false });
  }, [initialOffset]);

  const syncHead = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    headScroll.current?.scrollTo?.({ x: event.nativeEvent.contentOffset.x, animated: false });
  }, []);

  const columnWidth = useRef(0);
  const dayCount = columnList.length;
  const measureColumns = useCallback(
    (event: LayoutChangeEvent) => {
      columnWidth.current = dayCount > 0 ? event.nativeEvent.layout.width / dayCount : 0;
    },
    [dayCount]
  );

  const [raisedColumn, setRaisedColumn] = useState<number | null>(null);
  const handleDragActive = useCallback((dayIndex: number, active: boolean) => {
    setRaisedColumn((current) => (active ? dayIndex : current === dayIndex ? null : current));
  }, []);
  // iOS lets a scroll view keep scrolling under a drag that starts inside it, which
  // would pull the event away from the finger. (Web holds the page with touch-action.)
  const canScroll = isWeb || raisedColumn === null;

  const slotNodes = useRef(new Map<string, View>());
  const slotCount = slots.length;
  const handleSlotKeyDown = useCallback(
    (event: KeyboardEventLike, dayIndex: number, slotIndex: number) => {
      const { key, ctrl, meta, alt } = readKey(event);
      if (ctrl || meta || alt) return;
      const horizontal = isRTL ? -1 : 1;
      let target: [number, number] | null = null;
      if (key === 'ArrowUp') target = [dayIndex, slotIndex - 1];
      else if (key === 'ArrowDown') target = [dayIndex, slotIndex + 1];
      else if (key === 'ArrowLeft') target = [dayIndex - horizontal, slotIndex];
      else if (key === 'ArrowRight') target = [dayIndex + horizontal, slotIndex];
      else if (key === 'Home') target = [dayIndex, 0];
      else if (key === 'End') target = [dayIndex, slotCount - 1];
      if (!target) return;
      consumeEvent(event);
      const node = slotNodes.current.get(`${target[0]}:${target[1]}`);
      if (node) focusNode(node);
    },
    [isRTL, slotCount]
  );

  const scrollable = dayCount > 1;
  const contentMinWidth = dayCount * dayColumnMinWidth;
  const allDayHeight = Math.max(1, layout.laneCount) * LANE_HEIGHT + EVENT_BAR_GAP;
  const titleOf = (entry: ResourceEntry) => entry.resource?.title ?? labels.unassigned;

  const headContent = (
    <View style={styles.fill}>
      <View style={styles.row}>
        {columnList.map(({ key, day, entry }) => {
          if (entry) {
            return (
              <View
                key={key}
                accessible
                {...a11yProps({ label: titleOf(entry) })}
                style={[styles.resourceHeader, { minWidth: dayColumnMinWidth }]}
                testID={`schedule-resource-header-${entry.id ?? 'unassigned'}`}
              >
                {entry.resource?.color ? (
                  <View
                    style={[
                      styles.resourceSwatch,
                      { backgroundColor: resolveEventColors(theme, entry.resource.color).backgroundColor },
                    ]}
                  />
                ) : null}
                <Text size="sm" fw="semibold" numberOfLines={1} style={styles.resourceTitle}>
                  {titleOf(entry)}
                </Text>
              </View>
            );
          }
          const today = highlightToday && dayKey(day) === todayKey;
          const content = (
            <>
              <Text size="xs" fw="medium" style={styles.weekday}>
                {formatWeekdayShort(day, locale)}
              </Text>
              <View style={[styles.dayNumber, today && styles.dayNumberToday]}>
                <Text size="sm" fw="semibold" style={today ? styles.dayTextToday : styles.dayText}>
                  {day.getDate()}
                </Text>
              </View>
            </>
          );
          const a11y = a11yProps({
            role: onDayPress ? 'button' : undefined,
            label: formatFullDate(day, locale),
            current: today ? 'date' : undefined,
          });
          return onDayPress ? (
            <Pressable
              key={key}
              onPress={() => onDayPress(day)}
              {...a11y}
              style={({ pressed }) => [styles.dayHeader, { minWidth: dayColumnMinWidth }, pressed && styles.dayHeaderPressed]}
            >
              {content}
            </Pressable>
          ) : (
            <View key={key} accessible {...a11y} style={[styles.dayHeader, { minWidth: dayColumnMinWidth }]}>
              {content}
            </View>
          );
        })}
      </View>
      {withAllDayRow ? (
        <View style={[styles.allDay, { height: allDayHeight }]} testID="schedule-all-day-row">
          <View style={[styles.row, styles.fill]}>
            {columnList.map(({ key }) => (
              <View key={key} style={[styles.allDayCell, { minWidth: dayColumnMinWidth }]} />
            ))}
          </View>
          {layout.allDay.map((segment) => (
            <View
              key={groups ? `${segment.startIndex}:${segment.event.id}` : `${segment.event.id}`}
              testID={`schedule-all-day-event-${segment.event.id}`}
              style={[
                styles.allDaySegment,
                {
                  start: percent(segment.startIndex / dayCount),
                  width: percent(segment.span / dayCount),
                  top: segment.lane * LANE_HEIGHT + EVENT_BAR_GAP,
                },
              ]}
            >
              <EventChip
                event={segment.event}
                variant="bar"
                view={view}
                locale={locale}
                labels={labels}
                startsBefore={segment.startsBefore}
                continuesAfter={segment.continuesAfter}
                renderEvent={renderEvent}
                onPress={onEventPress}
              />
            </View>
          ))}
        </View>
      ) : null}
    </View>
  );

  const columns = (
    <View style={[styles.row, styles.fill]} onLayout={measureColumns} testID="schedule-day-columns">
      {columnList.map(({ key, day, entry }, dayIndex) => (
        <DayColumn
          key={key}
          day={day}
          dayIndex={dayIndex}
          days={days}
          columnCount={dayCount}
          resource={entry}
          resourceTitle={entry ? titleOf(entry) : undefined}
          resourceIds={resourceIds}
          segments={layout.columns[dayIndex] ?? []}
          slots={slots}
          geometry={geometry}
          labelInterval={labelInterval}
          minWidth={dayColumnMinWidth}
          styles={styles}
          businessHours={businessHours}
          weekendDays={weekendDays}
          nowMinutes={showNow && dayKey(day) === todayKey ? nowMinutes : null}
          raised={raisedColumn === dayIndex}
          view={view}
          locale={locale}
          labels={labels}
          isRTL={isRTL}
          renderEvent={renderEvent}
          onEventPress={onEventPress}
          onSlotPress={onSlotPress}
          onSlotKeyDown={handleSlotKeyDown}
          slotNodes={slotNodes}
          draggable={withEventsDragAndDrop}
          resizable={withEventResize}
          columnWidth={columnWidth}
          onEventDrop={onEventDrop}
          onEventResize={onEventResize}
          onDragActiveChange={handleDragActive}
        />
      ))}
    </View>
  );

  return (
    <View ref={rootRef} style={[styles.root, style]} testID={testID}>
      {header}
      <View style={styles.frame}>
        <View style={styles.head}>
          <View style={[styles.gutter, styles.gutterHead]}>
            {withAllDayRow ? (
              <Text size="xs" style={styles.gutterText}>
                {labels.allDay}
              </Text>
            ) : null}
          </View>
          {scrollable ? (
            <ScrollView
              ref={headScroll}
              horizontal
              scrollEnabled={false}
              showsHorizontalScrollIndicator={false}
              style={styles.fill}
              contentContainerStyle={[styles.grow, { minWidth: contentMinWidth }]}
            >
              {headContent}
            </ScrollView>
          ) : (
            headContent
          )}
        </View>
        <ScrollView
          ref={bodyScroll}
          showsVerticalScrollIndicator={false}
          scrollEnabled={canScroll}
          contentOffset={initialContentOffset}
          testID="schedule-time-scroll"
        >
          <View style={styles.body}>
            <View style={[styles.gutter, { height: slots.length * slotHeight }]} {...a11yProps({ hidden: true })}>
              {slots.map((slot, index) =>
                (slot - minTime) % labelInterval === 0 ? (
                  <Text key={slot} size="xs" style={[styles.slotLabel, styles.gutterText, { top: index * slotHeight - 7 }]}>
                    {formatSlotTime(dateAtMinutes(days[0] ?? now, slot), locale)}
                  </Text>
                ) : null
              )}
            </View>
            {scrollable ? (
              <ScrollView
                horizontal
                scrollEnabled={canScroll}
                onScroll={syncHead}
                scrollEventThrottle={16}
                style={styles.fill}
                contentContainerStyle={[styles.grow, { minWidth: contentMinWidth }]}
                testID="schedule-day-scroll"
              >
                {columns}
              </ScrollView>
            ) : (
              columns
            )}
          </View>
        </ScrollView>
      </View>
    </View>
  );
}
