import React from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import {
  a11yProps,
  createThemedStyles,
  resolveRadius,
  resolveSpacing,
  Text,
  useTheme,
  type PlocksTheme,
} from '@plocks/ui';

import { resolveEventColors } from '../../core/colors';
import { formatEventLabel, formatEventTime, formatTimeRange } from '../../core/format';
import type { ScheduleLabels } from '../../core/labels';
import type { DaySegment, NormalizedEvent, RenderEvent, RenderEventContext, ScheduleEvent } from '../../core/types';

const px = (value: number | 'auto'): number => (typeof value === 'number' ? value : 0);

const getStyles = createThemedStyles((theme: PlocksTheme) =>
  StyleSheet.create({
    item: {
      flexDirection: 'row',
      alignItems: 'stretch',
      gap: px(resolveSpacing(theme, 'sm')),
      paddingVertical: px(resolveSpacing(theme, 'sm')),
      paddingHorizontal: px(resolveSpacing(theme, 'md')),
      minHeight: 44,
    },
    pressed: { backgroundColor: theme.backgrounds.pressed },
    marker: { width: 4, borderRadius: resolveRadius(theme, 'full') },
    body: { flex: 1, justifyContent: 'center' },
    title: { color: theme.text.primary },
    time: { color: theme.text.secondary },
  })
);

export interface EventListItemProps {
  event: NormalizedEvent;
  /** The part of the event on the listed day; its time is shown instead of the whole event's. */
  segment?: DaySegment;
  view: RenderEventContext['view'];
  locale: string;
  labels: ScheduleLabels;
  renderEvent?: RenderEvent;
  onPress?: (event: ScheduleEvent) => void;
  testID?: string;
}

/** An event as a list row: color marker, title, time. Used by the agenda and the day lists. */
export const EventListItem = React.memo(function EventListItem({
  event,
  segment,
  view,
  locale,
  labels,
  renderEvent,
  onPress,
  testID,
}: EventListItemProps) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { backgroundColor, textColor } = resolveEventColors(theme, event.color);
  const startsBefore = segment?.startsBefore ?? false;
  const continuesAfter = segment?.continuesAfter ?? false;
  // A day's slice of a longer timed event shows the hours it takes that day.
  const timeLabel =
    segment && !event.allDay && (startsBefore || continuesAfter)
      ? startsBefore && continuesAfter
        ? labels.allDay
        : formatTimeRange(segment.start, segment.end, locale, labels)
      : formatEventTime(event, locale, labels);

  return (
    <Pressable
      onPress={() => onPress?.(event.source)}
      {...a11yProps({ role: 'button', label: formatEventLabel(event, locale, labels) })}
      testID={testID}
      style={({ pressed }) => [styles.item, pressed && styles.pressed]}
    >
      {renderEvent ? (
        renderEvent(event.source, {
          view,
          backgroundColor,
          textColor,
          allDay: event.allDay,
          startsBefore,
          continuesAfter,
          timeLabel,
        })
      ) : (
        <>
          <View style={[styles.marker, { backgroundColor }]} />
          <View style={styles.body}>
            <Text size="sm" fw="medium" numberOfLines={2} style={styles.title}>
              {event.title}
            </Text>
            <Text size="xs" style={styles.time}>
              {timeLabel}
            </Text>
          </View>
        </>
      )}
    </Pressable>
  );
});
