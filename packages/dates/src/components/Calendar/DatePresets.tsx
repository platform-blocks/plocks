import React, { useMemo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import {
  a11yProps,
  createThemedStyles,
  onColor,
  resolveRadius,
  resolveSpacing,
  useTheme,
  webStyle,
  Text,
} from '@plocks/ui';
import type { PlocksTheme } from '@plocks/ui';
import { dateUtils } from './utils';

/** A quick-pick date (see `presets`). */
export interface DatePreset {
  /** Text of the preset button (also its accessible name). */
  label: string;
  /**
   * The date it picks: a `Date`, a date string (`'2026-03-10'`,
   * `'2026-03-10T09:30'`, `'3/10/2026'`), or a function returning a `Date`
   * (resolved when the panel renders, so `() => new Date()` is always "now").
   */
  value: Date | string | (() => Date);
}

const DATE_ONLY = /^\d{4}-\d{1,2}-\d{1,2}$|^\d{1,2}[/-]\d{1,2}[/-]\d{4}$/;

/** Resolves a preset value to a valid `Date`, or `null`. Date-only strings are local midnight. */
export function resolvePresetDate(value: DatePreset['value'] | null | undefined): Date | null {
  if (value == null) return null;
  const raw = typeof value === 'function' ? value() : value;
  if (raw instanceof Date) return Number.isFinite(raw.getTime()) ? new Date(raw) : null;
  if (typeof raw !== 'string') return null;
  const text = raw.trim();
  // `new Date('2026-03-10')` is UTC midnight; a calendar preset means the local day.
  if (DATE_ONLY.test(text)) return dateUtils.parseDate(text);
  const parsed = new Date(text);
  return Number.isFinite(parsed.getTime()) ? parsed : null;
}

export interface DatePresetsProps {
  presets: readonly DatePreset[];
  /** The current date(s); a matching preset shows as pressed. */
  value?: Date | null;
  /** Compare the time of day too (date + time pickers). @default false */
  withTime?: boolean;
  minDate?: Date;
  maxDate?: Date;
  onSelect: (date: Date, preset: DatePreset) => void;
  disabled?: boolean;
  /** Accessible name of the group. @default 'Presets' */
  accessibilityLabel?: string;
  testID?: string;
}

const getStyles = createThemedStyles((theme: PlocksTheme) => {
  const styles = StyleSheet.create({
    root: { marginTop: resolveSpacing(theme, 'md') as number, alignSelf: 'stretch' },
    row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: resolveSpacing(theme, 'xs') as number },
    button: {
      paddingHorizontal: resolveSpacing(theme, 'sm') as number,
      paddingVertical: resolveSpacing(theme, 'xs') as number,
      borderRadius: resolveRadius(theme, 'md'),
      borderWidth: 1,
      borderColor: theme.backgrounds.borderStrong,
    },
    pressed: { backgroundColor: theme.backgrounds.pressed },
    active: { backgroundColor: theme.colors.primary[5], borderColor: theme.colors.primary[5] },
    text: { color: theme.text.primary },
    textActive: { color: theme.text.onPrimary ?? onColor(theme, theme.colors.primary[5]) },
    dimmed: { opacity: 0.5 },
  });
  return styles;
});

/**
 * Preset date buttons for the date pickers — the date counterpart of
 * TimePicker's presets. Each preset is a button (`aria-pressed` when it
 * matches the value) inside a group named "Presets"; presets outside
 * `minDate` / `maxDate` are disabled and unparseable ones are skipped.
 * @internal
 */
export function DatePresets({
  presets,
  value,
  withTime = false,
  minDate,
  maxDate,
  onSelect,
  disabled = false,
  accessibilityLabel = 'Presets',
  testID,
}: DatePresetsProps) {
  const theme = useTheme();
  const styles = getStyles(theme);

  const items = useMemo(
    () =>
      presets
        .map((preset) => ({ preset, date: resolvePresetDate(preset.value) }))
        .filter((item): item is { preset: DatePreset; date: Date } => item.date !== null),
    [presets]
  );

  if (items.length === 0) return null;

  return (
    <View style={styles.root} testID={testID} {...a11yProps({ role: 'group', label: accessibilityLabel })}>
      <View style={styles.row}>
        {items.map(({ preset, date }, index) => {
          const active =
            !!value && (withTime ? value.getTime() === date.getTime() : dateUtils.isSameDay(value, date));
          const blocked = disabled || (!!minDate && date < minDate) || (!!maxDate && date > maxDate);
          return (
            <Pressable
              key={`${preset.label}-${index}`}
              // Function presets ("now") are resolved again at press time.
              onPress={() => onSelect(resolvePresetDate(preset.value) ?? date, preset)}
              disabled={blocked}
              {...a11yProps({ role: 'button', label: preset.label, pressed: active, disabled: blocked })}
              style={({ pressed }) => [
                styles.button,
                active ? styles.active : pressed && !blocked ? styles.pressed : null,
                blocked ? styles.dimmed : null,
                webStyle({ cursor: blocked ? 'not-allowed' : 'pointer' }),
              ]}
            >
              <Text size="sm" fw={active ? 'semibold' : 'medium'} style={active ? styles.textActive : styles.text}>
                {preset.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
