import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from 'react-native';
import {
  a11yProps,
  consumeEvent,
  createThemedStyles,
  factory,
  focusNode,
  isWeb,
  readKey,
  resolveRadius,
  resolveSpacing,
  Text,
  useDirection,
  useStyleProps,
  useTheme,
  webProps,
  withAlpha,
  type KeyboardEventLike,
  type PlocksTheme,
} from '@plocks/ui';

import { resolveEventColors } from '../../core/colors';
import {
  addDays,
  dateAtMinutes,
  dayKey,
  DEFAULT_WEEKEND_DAYS,
  getWeekDays,
  isDayOutOfRange,
  minutesOfDay,
  parseTime,
  resolveFirstDayOfWeek,
  startOfDay,
  startOfWeek,
} from '../../core/dates';
import { normalizeEvents } from '../../core/events';
import { formatFullDate, formatSlotTime, formatTime, formatWeekdayShort } from '../../core/format';
import { useScheduleLabels, useScheduleLocale, type ScheduleLabels } from '../../core/labels';
import { formatViewTitle, shiftDate } from '../../core/navigation';
import { groupEventsByResource, type ResourceEntry } from '../../core/resources';
import { getBusinessSpans, getClosedSpans } from '../../core/timeGrid';
import {
  axisToOffset,
  createTimelineAxis,
  dateToAxis,
  getRowOffsets,
  getVisibleRows,
  layoutTimeline,
  type TimelineAxis,
  type TimelineSegment,
} from '../../core/timeline';
import type { RenderEvent, ResourceId, ScheduleEvent, ScheduleSlot } from '../../core/types';
import { ScheduleHeader } from '../shared/ScheduleHeader';
import { useDateProp, useScheduleDate } from '../shared/useScheduleDate';
import { useNow } from '../TimeGrid/TimeGrid';
import {
  DraggableTimelineEvent,
  getTimelineRowHeight,
  StaticTimelineEvent,
  TIMELINE_MIN_BAR_WIDTH,
} from './TimelineEvent';
import type { ResourceTimelineViewProps } from './types';

const px = (value: number | 'auto'): number => (typeof value === 'number' ? value : 0);

/** Rows are rendered this far above and below the viewport, in px. */
const OVERSCAN = 240;
/** Scroll positions are tracked in steps of this many px, so scrolling re-renders the window only now and then. */
const SCROLL_STEP = 48;
/** Viewport height assumed until the scroller has been measured. */
const INITIAL_VIEWPORT = 720;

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
    corner: {
      justifyContent: 'flex-end',
      paddingHorizontal: px(resolveSpacing(theme, 'sm')),
      paddingBottom: 4,
      borderEndWidth: StyleSheet.hairlineWidth,
      borderEndColor: border,
    },
    mutedText: { color: theme.text.muted },
    fill: { flex: 1 },
    row: { flexDirection: 'row' },
    axisDay: { borderStartWidth: StyleSheet.hairlineWidth, borderStartColor: border },
    axisDayLabel: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
      paddingHorizontal: px(resolveSpacing(theme, 'xs')),
      paddingTop: 4,
    },
    axisDayText: { color: theme.text.secondary },
    axisDayToday: { color: primary },
    axisLabel: { paddingHorizontal: 4, paddingVertical: 4, overflow: 'hidden' },
    names: { borderEndWidth: StyleSheet.hairlineWidth, borderEndColor: border },
    name: {
      position: 'absolute',
      start: 0,
      end: 0,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      paddingHorizontal: px(resolveSpacing(theme, 'sm')),
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: border,
    },
    swatch: { width: 8, height: 8, borderRadius: 4 },
    nameText: { color: theme.text.primary, flexShrink: 1 },
    lane: {
      position: 'absolute',
      start: 0,
      end: 0,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderBottomColor: border,
    },
    laneRaised: { zIndex: 2 },
    slots: { position: 'absolute', top: 0, bottom: 0, start: 0, end: 0, flexDirection: 'row' },
    slotPressed: { backgroundColor: theme.backgrounds.pressed },
    backdrop: { position: 'absolute', top: 0, bottom: 0, start: 0, end: 0, pointerEvents: 'none' },
    line: { position: 'absolute', top: 0, bottom: 0, width: StyleSheet.hairlineWidth, backgroundColor: border },
    lineMinor: { backgroundColor: withAlpha(theme.text.muted, 0.18) },
    closed: { position: 'absolute', top: 0, bottom: 0, backgroundColor: theme.backgrounds.subtle },
    now: { position: 'absolute', top: 0, bottom: 0, width: 2, marginStart: -1, backgroundColor: now, zIndex: 5, pointerEvents: 'none' },
    nowDot: { position: 'absolute', start: -3, top: -4, width: 8, height: 8, borderRadius: 4, backgroundColor: now },
  });
  return styles;
});

type Styles = ReturnType<typeof getStyles>;

/** The slots of one day of the axis: their start minute and width in px. */
const getAxisSlots = (axis: TimelineAxis): { minutes: number; width: number }[] => {
  const slots: { minutes: number; width: number }[] = [];
  for (let minutes = axis.minTime; minutes < axis.maxTime; minutes += axis.slotDuration) {
    slots.push({ minutes, width: axisToOffset(Math.min(axis.slotDuration, axis.maxTime - minutes), axis) });
  }
  return slots;
};

interface BackdropProps {
  axis: TimelineAxis;
  labelInterval: number;
  businessHours: ResourceTimelineViewProps['businessHours'];
  weekendDays: readonly number[];
  styles: Styles;
}

/** Slot lines and closed-hours shading, drawn once behind every row. */
const Backdrop = React.memo(function Backdrop({ axis, labelInterval, businessHours, weekendDays, styles }: BackdropProps) {
  const slots = getAxisSlots(axis);
  return (
    <View style={styles.backdrop} {...a11yProps({ hidden: true })}>
      {axis.days.map((day, dayIndex) => {
        const origin = dayIndex * axis.dayWidth;
        return (
          <React.Fragment key={dayKey(day)}>
            {getClosedSpans(businessHours, day, axis.minTime, axis.maxTime, weekendDays).map(([from, to]) => (
              <View
                key={`closed-${from}`}
                testID="schedule-closed-hours"
                style={[
                  styles.closed,
                  { start: origin + axisToOffset(from - axis.minTime, axis), width: axisToOffset(to - from, axis) },
                ]}
              />
            ))}
            {slots.map(({ minutes }, index) =>
              dayIndex === 0 && index === 0 ? null : (
                <View
                  key={minutes}
                  style={[
                    styles.line,
                    (minutes - axis.minTime) % labelInterval !== 0 && styles.lineMinor,
                    { start: origin + axisToOffset(minutes - axis.minTime, axis) },
                  ]}
                />
              )
            )}
          </React.Fragment>
        );
      })}
    </View>
  );
});

interface RowSlotsProps {
  axis: TimelineAxis;
  rowIndex: number;
  resourceId: ResourceId | null;
  title: string;
  /** This row holds the tab stop of the slots. */
  tabStop: boolean;
  locale: string;
  labels: ScheduleLabels;
  styles: Styles;
  onSlotPress: (slot: ScheduleSlot) => void;
  onSlotKeyDown: (event: KeyboardEventLike, rowIndex: number, slotIndex: number) => void;
  slotNodes: React.MutableRefObject<Map<string, View>>;
}

/** The pressable slots of one row. Memoized apart from the row's events, which change far more often. */
const RowSlots = React.memo(function RowSlots({
  axis,
  rowIndex,
  resourceId,
  title,
  tabStop,
  locale,
  labels,
  styles,
  onSlotPress,
  onSlotKeyDown,
  slotNodes,
}: RowSlotsProps) {
  const slots = getAxisSlots(axis);
  return (
    <View style={styles.slots}>
      {axis.days.map((day, dayIndex) => {
        const dateLabel = formatFullDate(day, locale);
        return slots.map(({ minutes, width }, index) => {
          const slotIndex = dayIndex * slots.length + index;
          const start = dateAtMinutes(day, minutes);
          return (
            <Pressable
              key={slotIndex}
              ref={(node) => {
                const key = `${rowIndex}:${slotIndex}`;
                if (node) slotNodes.current.set(key, node);
                else slotNodes.current.delete(key);
              }}
              onPress={() =>
                onSlotPress({
                  start,
                  end: dateAtMinutes(day, Math.min(minutes + axis.slotDuration, axis.maxTime)),
                  date: dateAtMinutes(day, 0),
                  resourceId,
                })
              }
              {...a11yProps({ role: 'button', label: labels.resourceSlot(title, dateLabel, formatTime(start, locale)) })}
              {...webProps({
                tabIndex: tabStop && slotIndex === 0 ? 0 : -1,
                onKeyDown: (event) => onSlotKeyDown(event, rowIndex, slotIndex),
              })}
              style={({ pressed }) => [{ width }, pressed && styles.slotPressed]}
            />
          );
        });
      })}
    </View>
  );
});

interface TimelineRowProps {
  entry: ResourceEntry;
  title: string;
  rowIndex: number;
  top: number;
  height: number;
  segments: TimelineSegment[];
  axis: TimelineAxis;
  resourceIds: ReadonlyArray<ResourceId | null>;
  rowOffsets: React.MutableRefObject<number[]>;
  raised: boolean;
  tabStop: boolean;
  styles: Styles;
  locale: string;
  labels: ScheduleLabels;
  isRTL: boolean;
  renderEvent?: RenderEvent;
  onEventPress?: (event: ScheduleEvent) => void;
  onSlotPress?: (slot: ScheduleSlot) => void;
  onSlotKeyDown: (event: KeyboardEventLike, rowIndex: number, slotIndex: number) => void;
  slotNodes: React.MutableRefObject<Map<string, View>>;
  draggable: boolean;
  resizable: boolean;
  onEventDrop?: ResourceTimelineViewProps['onEventDrop'];
  onEventResize?: ResourceTimelineViewProps['onEventResize'];
  onDragActiveChange: (rowIndex: number, active: boolean) => void;
  registerEvent: (key: string, node: View | null) => void;
  requestFocus: (key: string) => void;
}

const TimelineRow = React.memo(function TimelineRow({
  entry,
  title,
  rowIndex,
  top,
  height,
  segments,
  axis,
  resourceIds,
  rowOffsets,
  raised,
  tabStop,
  styles,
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
  onEventDrop,
  onEventResize,
  onDragActiveChange,
  registerEvent,
  requestFocus,
}: TimelineRowProps) {
  const Event = draggable || resizable ? DraggableTimelineEvent : StaticTimelineEvent;
  return (
    <View
      style={[styles.lane, { top, height }, raised && styles.laneRaised]}
      {...a11yProps({ role: 'group', label: title })}
      testID={`schedule-resource-row-${entry.id ?? 'unassigned'}`}
    >
      {onSlotPress ? (
        <RowSlots
          axis={axis}
          rowIndex={rowIndex}
          resourceId={entry.id}
          title={title}
          tabStop={tabStop}
          locale={locale}
          labels={labels}
          styles={styles}
          onSlotPress={onSlotPress}
          onSlotKeyDown={onSlotKeyDown}
          slotNodes={slotNodes}
        />
      ) : null}
      {segments.map((segment) => (
        <Event
          key={`${segment.event.id}`}
          segment={segment}
          axis={axis}
          rowIndex={rowIndex}
          resourceIds={resourceIds}
          rowOffsets={rowOffsets}
          locale={locale}
          labels={labels}
          isRTL={isRTL}
          renderEvent={renderEvent}
          onEventPress={onEventPress}
          draggable={draggable}
          resizable={resizable}
          onEventDrop={onEventDrop}
          onEventResize={onEventResize}
          onDragActiveChange={onDragActiveChange}
          registerEvent={registerEvent}
          requestFocus={requestFocus}
        />
      ))}
    </View>
  );
});

/**
 * Resources as rows with time running across: one day, or a week. Events are
 * bars on the axis; bars that overlap stack inside their row. The resource
 * names stay pinned while the axis scrolls sideways, and only the rows near
 * the viewport are rendered, so hundreds of resources stay usable — give the
 * view a height (`h`, `mah`, or a flex parent) so it has a viewport to window
 * against.
 *
 * Events that name no listed resource are left out unless `withUnassigned`
 * adds a row for them.
 */
export const ResourceTimelineView = factory<{ props: ResourceTimelineViewProps; ref: View }>((props, ref) => {
  const {
    resources,
    withUnassigned = false,
    range = 'day',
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
    slotDuration: slotDurationProp = 60,
    slotLabelInterval = 60,
    slotWidth: slotWidthProp = 64,
    minTime: minTimeProp,
    maxTime: maxTimeProp,
    businessHours,
    resourceColumnWidth = 160,
    renderResource,
    withCurrentTimeIndicator = true,
    scrollToCurrentTime = true,
    initialScrollTime,
    onSlotPress,
    withEventsDragAndDrop = false,
    withEventResize = false,
    onEventDrop,
    onEventResize,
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

  const slotDuration = slotDurationProp > 0 ? slotDurationProp : 60;
  const minTime = parseTime(minTimeProp, 0);
  const maxTime = Math.max(minTime + slotDuration, parseTime(maxTimeProp, 1440));
  const labelInterval = Math.max(slotDuration, slotLabelInterval);

  const anchor = (range === 'week' ? startOfWeek(date, firstDayOfWeek) : startOfDay(date)).getTime();
  const days = useMemo(
    () =>
      range === 'week'
        ? getWeekDays(new Date(anchor), { firstDayOfWeek, withWeekendDays, weekendDays })
        : [new Date(anchor)],
    [range, anchor, firstDayOfWeek, withWeekendDays, weekendDays]
  );

  // Slots widen to fill the room the axis has; they never get narrower than `slotWidth`.
  const [bodyWidth, setBodyWidth] = useState(0);
  const measureBody = useCallback((event: LayoutChangeEvent) => setBodyWidth(Math.floor(event.nativeEvent.layout.width)), []);
  const slotCount = (days.length * (maxTime - minTime)) / slotDuration;
  const baseSlotWidth = slotWidthProp > 0 ? slotWidthProp : 64;
  const slotWidth = slotCount > 0 ? Math.max(baseSlotWidth, bodyWidth / slotCount) : baseSlotWidth;

  const axis = useMemo(
    () => createTimelineAxis({ days, minTime, maxTime, slotDuration, slotWidth }),
    [days, minTime, maxTime, slotDuration, slotWidth]
  );
  const normalized = useMemo(() => normalizeEvents(events), [events]);
  const groups = useMemo(
    () => groupEventsByResource(normalized, resources, { withUnassigned }),
    [normalized, resources, withUnassigned]
  );
  const layout = useMemo(
    () => layoutTimeline(groups.events, axis, { minDuration: (TIMELINE_MIN_BAR_WIDTH / axis.slotWidth) * axis.slotDuration }),
    [groups, axis]
  );
  const offsets = useMemo(() => getRowOffsets(layout.rows.map((row) => getTimelineRowHeight(row.laneCount))), [layout]);
  const resourceIds = useMemo(() => groups.entries.map((entry) => entry.id), [groups]);
  const rowOffsets = useRef(offsets);
  rowOffsets.current = offsets;
  const rowCount = groups.entries.length;
  const totalHeight = offsets[offsets.length - 1] ?? 0;

  // Vertical windowing: only the rows around the viewport are rendered.
  const [viewport, setViewport] = useState({ top: 0, height: INITIAL_VIEWPORT });
  const handleScroll = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const top = Math.floor(Math.max(0, event.nativeEvent.contentOffset.y) / SCROLL_STEP) * SCROLL_STEP;
    setViewport((current) => (current.top === top ? current : { ...current, top }));
  }, []);
  const measureViewport = useCallback((event: LayoutChangeEvent) => {
    const height = Math.ceil(event.nativeEvent.layout.height);
    setViewport((current) => (current.height === height || height <= 0 ? current : { ...current, height }));
  }, []);
  const [firstRow, lastRow] = getVisibleRows(offsets, viewport.top, viewport.height + SCROLL_STEP, OVERSCAN);

  const now = useNow(withCurrentTimeIndicator || highlightToday);
  const todayKey = dayKey(now);
  const nowMinutes = minutesOfDay(now);
  const todayShown = days.some((day) => dayKey(day) === todayKey);
  const showNow = withCurrentTimeIndicator && todayShown && nowMinutes >= minTime && nowMinutes <= maxTime;

  // Where the axis opens. Computed once: later renders must not move the user's scroll position.
  const [initialOffset] = useState(() => {
    const current = new Date();
    const base = createTimelineAxis({ days, minTime, maxTime, slotDuration, slotWidth: baseSlotWidth });
    let position: number | undefined;
    if (scrollToCurrentTime && days.some((day) => dayKey(day) === dayKey(current))) {
      position = dateToAxis(current, base) - 60;
    } else if (initialScrollTime !== undefined) {
      position = parseTime(initialScrollTime, 0) - minTime;
    } else if (businessHours && days[0]) {
      const spans = getBusinessSpans(businessHours, days[0], weekendDays);
      if (spans.length > 0) position = spans[0][0] - minTime - 30;
    }
    if (position === undefined) return 0;
    return Math.max(0, Math.round(axisToOffset(Math.min(base.length, Math.max(0, position)), base)));
  });
  const initialContentOffset = useMemo(() => ({ x: initialOffset, y: 0 }), [initialOffset]);
  const bodyScroll = useRef<ScrollView>(null);
  const headScroll = useRef<ScrollView>(null);
  useEffect(() => {
    // `contentOffset` covers native; react-native-web needs the imperative call.
    if (initialOffset > 0) {
      bodyScroll.current?.scrollTo?.({ x: initialOffset, animated: false });
      headScroll.current?.scrollTo?.({ x: initialOffset, animated: false });
    }
  }, [initialOffset]);
  const syncHead = useCallback((event: NativeSyntheticEvent<NativeScrollEvent>) => {
    headScroll.current?.scrollTo?.({ x: event.nativeEvent.contentOffset.x, animated: false });
  }, []);

  const [raisedRow, setRaisedRow] = useState<number | null>(null);
  const handleDragActive = useCallback((rowIndex: number, active: boolean) => {
    setRaisedRow((current) => (active ? rowIndex : current === rowIndex ? null : current));
  }, []);
  // iOS lets a scroll view keep scrolling under a drag that starts inside it, which
  // would pull the event away from the finger. (Web holds the page with touch-action.)
  const canScroll = isWeb || raisedRow === null;

  // An event moved to another row from the keyboard is a new element there: focus follows it.
  const eventNodes = useRef(new Map<string, View>());
  const pendingFocus = useRef<string | null>(null);
  const registerEvent = useCallback((key: string, node: View | null) => {
    if (node) eventNodes.current.set(key, node);
    else eventNodes.current.delete(key);
  }, []);
  const requestFocus = useCallback((key: string) => {
    pendingFocus.current = key;
  }, []);
  useEffect(() => {
    const key = pendingFocus.current;
    if (!key) return;
    const node = eventNodes.current.get(key);
    if (node) {
      pendingFocus.current = null;
      focusNode(node);
    }
  });

  const slotNodes = useRef(new Map<string, View>());
  const slotsPerRow = Math.ceil((maxTime - minTime) / slotDuration) * days.length;
  const handleSlotKeyDown = useCallback(
    (event: KeyboardEventLike, rowIndex: number, slotIndex: number) => {
      const { key, ctrl, meta, alt } = readKey(event);
      if (ctrl || meta || alt) return;
      const horizontal = isRTL ? -1 : 1;
      let target: [number, number] | null = null;
      if (key === 'ArrowUp') target = [rowIndex - 1, slotIndex];
      else if (key === 'ArrowDown') target = [rowIndex + 1, slotIndex];
      else if (key === 'ArrowLeft') target = [rowIndex, slotIndex - horizontal];
      else if (key === 'ArrowRight') target = [rowIndex, slotIndex + horizontal];
      else if (key === 'Home') target = [rowIndex, 0];
      else if (key === 'End') target = [rowIndex, slotsPerRow - 1];
      if (!target) return;
      consumeEvent(event);
      const node = slotNodes.current.get(`${target[0]}:${target[1]}`);
      if (node) focusNode(node);
    },
    [isRTL, slotsPerRow]
  );

  const titleOf = (entry: ResourceEntry) => entry.resource?.title ?? labels.unassigned;
  const rows: number[] = [];
  for (let index = firstRow; index <= lastRow && index < rowCount; index += 1) rows.push(index);

  const rangeOptions = { firstDayOfWeek, withWeekendDays, weekendDays, timelineRange: range };
  const first = days[0] ?? new Date(anchor);
  const last = days[days.length - 1] ?? first;
  const axisSlots = getAxisSlots(axis);
  const labelEvery = Math.max(1, Math.round(labelInterval / slotDuration));

  return (
    <View ref={ref} style={[styles.root, spacingStyles, style]} testID={testID}>
      {withHeader ? (
        <ScheduleHeader
          title={formatViewTitle(date, 'resource-timeline', locale, rangeOptions)}
          labels={labels}
          onPrevious={() => setDate(shiftDate(date, 'resource-timeline', -1, rangeOptions))}
          onNext={() => setDate(shiftDate(date, 'resource-timeline', 1, rangeOptions))}
          onToday={() => setDate(new Date())}
          previousDisabled={!!minDate && isDayOutOfRange(addDays(first, -1), minDate, null)}
          nextDisabled={!!maxDate && isDayOutOfRange(addDays(last, 1), null, maxDate)}
        />
      ) : null}
      <View style={styles.frame}>
        <View style={styles.head}>
          <View style={[styles.corner, { width: resourceColumnWidth }]}>
            <Text size="xs" fw="medium" style={styles.mutedText}>
              {labels.resources}
            </Text>
          </View>
          <ScrollView
            ref={headScroll}
            horizontal
            scrollEnabled={false}
            showsHorizontalScrollIndicator={false}
            style={styles.fill}
            contentOffset={initialContentOffset}
            {...a11yProps({ hidden: true })}
            testID="schedule-timeline-axis"
          >
            <View style={[styles.row, { width: axis.width }]}>
              {axis.days.map((day, dayIndex) => {
                const today = highlightToday && dayKey(day) === todayKey;
                return (
                  <View key={dayKey(day)} style={[dayIndex > 0 && styles.axisDay, { width: axis.dayWidth }]}>
                    {axis.days.length > 1 ? (
                      <View style={styles.axisDayLabel}>
                        <Text size="xs" fw="semibold" style={today ? styles.axisDayToday : styles.axisDayText}>
                          {`${formatWeekdayShort(day, locale)} ${day.getDate()}`}
                        </Text>
                      </View>
                    ) : null}
                    <View style={styles.row}>
                      {axisSlots.map(({ minutes, width }, index) => (
                        <View key={minutes} style={[styles.axisLabel, { width }]}>
                          {index % labelEvery === 0 ? (
                            <Text size="xs" numberOfLines={1} style={styles.mutedText}>
                              {formatSlotTime(dateAtMinutes(day, minutes), locale)}
                            </Text>
                          ) : null}
                        </View>
                      ))}
                    </View>
                  </View>
                );
              })}
            </View>
          </ScrollView>
        </View>
        <ScrollView
          showsVerticalScrollIndicator={false}
          scrollEnabled={canScroll}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          onLayout={measureViewport}
          testID="schedule-timeline-scroll"
        >
          <View style={[styles.row, { height: totalHeight }]}>
            <View
              style={[styles.names, { width: resourceColumnWidth }]}
              {...a11yProps({ role: 'list', label: labels.resources })}
              testID="schedule-resource-names"
            >
              {rows.map((index) => {
                const entry = groups.entries[index];
                const title = titleOf(entry);
                return (
                  <View
                    key={entry.key}
                    accessible
                    {...a11yProps({ role: 'listitem', label: title })}
                    style={[styles.name, { top: offsets[index], height: offsets[index + 1] - offsets[index] }]}
                    testID={`schedule-resource-name-${entry.id ?? 'unassigned'}`}
                  >
                    {renderResource ? (
                      renderResource(entry.resource ?? null)
                    ) : (
                      <>
                        {entry.resource?.color ? (
                          <View
                            style={[
                              styles.swatch,
                              { backgroundColor: resolveEventColors(theme, entry.resource.color).backgroundColor },
                            ]}
                          />
                        ) : null}
                        <Text size="sm" fw="medium" numberOfLines={2} style={styles.nameText}>
                          {title}
                        </Text>
                      </>
                    )}
                  </View>
                );
              })}
            </View>
            <ScrollView
              ref={bodyScroll}
              horizontal
              scrollEnabled={canScroll}
              onScroll={syncHead}
              scrollEventThrottle={16}
              onLayout={measureBody}
              style={styles.fill}
              contentOffset={initialContentOffset}
              testID="schedule-timeline-body"
            >
              <View style={{ width: axis.width, height: totalHeight }} testID="schedule-timeline-rows">
                <Backdrop
                  axis={axis}
                  labelInterval={labelInterval}
                  businessHours={businessHours}
                  weekendDays={weekendDays}
                  styles={styles}
                />
                {rows.map((index) => {
                  const entry = groups.entries[index];
                  return (
                    <TimelineRow
                      key={entry.key}
                      entry={entry}
                      title={titleOf(entry)}
                      rowIndex={index}
                      top={offsets[index]}
                      height={offsets[index + 1] - offsets[index]}
                      segments={layout.rows[index].segments}
                      axis={axis}
                      resourceIds={resourceIds}
                      rowOffsets={rowOffsets}
                      raised={raisedRow === index}
                      tabStop={index === firstRow}
                      styles={styles}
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
                      onEventDrop={onEventDrop}
                      onEventResize={onEventResize}
                      onDragActiveChange={handleDragActive}
                      registerEvent={registerEvent}
                      requestFocus={requestFocus}
                    />
                  );
                })}
                {showNow ? (
                  <View
                    testID="schedule-now-indicator"
                    {...a11yProps({ label: labels.currentTime(formatTime(now, locale)) })}
                    style={[styles.now, { start: axisToOffset(dateToAxis(now, axis), axis) }]}
                  >
                    <View style={styles.nowDot} />
                  </View>
                ) : null}
              </View>
            </ScrollView>
          </View>
        </ScrollView>
      </View>
    </View>
  );
}, { displayName: 'ResourceTimelineView' });
