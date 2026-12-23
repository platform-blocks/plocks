import React from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import {
  a11yProps,
  createThemedStyles,
  resolveRadius,
  resolveSpacing,
  Text,
  useTheme,
  webProps,
  type PlocksTheme,
  type WebKeyboardEvent,
} from '@plocks/ui';

import { resolveEventColors } from '../../core/colors';
import { formatEventLabel, formatEventTime } from '../../core/format';
import type { ScheduleLabels } from '../../core/labels';
import type { NormalizedEvent, RenderEvent, RenderEventContext, ScheduleEvent } from '../../core/types';

const px = (value: number | 'auto'): number => (typeof value === 'number' ? value : 0);

/** Height of an event bar in a month cell or the all-day row. */
export const EVENT_BAR_HEIGHT = 20;
/** Vertical gap between event bars. */
export const EVENT_BAR_GAP = 2;

const getStyles = createThemedStyles((theme: PlocksTheme) => {
  const radius = resolveRadius(theme, 'sm');
  return StyleSheet.create({
    bar: {
      height: EVENT_BAR_HEIGHT,
      borderRadius: radius,
      paddingHorizontal: px(resolveSpacing(theme, 'xs')),
      justifyContent: 'center',
      overflow: 'hidden',
    },
    block: {
      flex: 1,
      borderRadius: radius,
      paddingHorizontal: px(resolveSpacing(theme, 'xs')),
      paddingVertical: 2,
      overflow: 'hidden',
    },
    cutStart: { borderTopStartRadius: 0, borderBottomStartRadius: 0 },
    cutEnd: { borderTopEndRadius: 0, borderBottomEndRadius: 0 },
    cutTop: { borderTopStartRadius: 0, borderTopEndRadius: 0 },
    cutBottom: { borderBottomStartRadius: 0, borderBottomEndRadius: 0 },
    pressed: { opacity: 0.8 },
    row: { flexDirection: 'row', alignItems: 'center' },
  });
});

export interface EventChipProps {
  event: NormalizedEvent;
  /** `bar`: one line (month cells, all-day row). `block`: fills its box (time grid). */
  variant: 'bar' | 'block';
  view: RenderEventContext['view'];
  locale: string;
  labels: ScheduleLabels;
  startsBefore?: boolean;
  continuesAfter?: boolean;
  /** Show the time under the title (`block`). */
  withTime?: boolean;
  renderEvent?: RenderEvent;
  onPress?: (event: ScheduleEvent) => void;
  /** Appended to the accessible name (keyboard instructions). */
  hint?: string;
  onKeyDown?: (event: WebKeyboardEvent) => void;
  /** Receives the pressable's node, for views that move focus to an event. */
  chipRef?: React.Ref<View>;
  style?: StyleProp<ViewStyle>;
  children?: React.ReactNode;
  testID?: string;
}

/** A pressable, focusable event with its full accessible name. */
export const EventChip = React.memo(function EventChip({
  event,
  variant,
  view,
  locale,
  labels,
  startsBefore = false,
  continuesAfter = false,
  withTime = false,
  renderEvent,
  onPress,
  hint,
  onKeyDown,
  chipRef,
  style,
  children,
  testID,
}: EventChipProps) {
  const theme = useTheme();
  const styles = getStyles(theme);
  const { backgroundColor, textColor } = resolveEventColors(theme, event.color);
  const timeLabel = formatEventTime(event, locale, labels);
  const label = formatEventLabel(event, locale, labels);
  const isBar = variant === 'bar';

  const content = renderEvent ? (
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
    <View>
      <Text size="xs" fw="medium" numberOfLines={1} style={{ color: textColor }}>
        {event.title}
      </Text>
      {!isBar && withTime ? (
        <Text size="xs" numberOfLines={1} style={{ color: textColor, opacity: 0.85 }}>
          {timeLabel}
        </Text>
      ) : null}
    </View>
  );

  return (
    <Pressable
      ref={chipRef}
      onPress={() => onPress?.(event.source)}
      {...a11yProps({ role: 'button', label: hint ? `${label}. ${hint}` : label })}
      {...webProps({ onKeyDown })}
      testID={testID}
      style={({ pressed }) => [
        isBar ? styles.bar : styles.block,
        { backgroundColor },
        isBar && startsBefore && styles.cutStart,
        isBar && continuesAfter && styles.cutEnd,
        !isBar && startsBefore && styles.cutTop,
        !isBar && continuesAfter && styles.cutBottom,
        pressed && styles.pressed,
        style,
      ]}
    >
      {content}
      {children}
    </Pressable>
  );
});
