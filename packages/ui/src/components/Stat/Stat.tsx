import React, { createContext, useContext, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import type { Text as RNText, TextStyle } from 'react-native';

import { a11yProps } from '../../core/accessibility/a11yProps';
import { factory, withStatics } from '../../core/factory';
import { useI18n } from '../../core/i18n/I18nContext';
import { isNative, isWeb } from '../../core/platform';
import { resolveTextColor } from '../../core/theme/resolveColors';
import { useTheme } from '../../core/theme/ThemeProvider';
import { splitDuration } from '../../hooks/useCountdown/splitDuration';
import { useCountdown } from '../../hooks/useCountdown/useCountdown';
import { resolveFontSize, resolveLineHeight } from '../../core/theme/tokens';
import type { SizeValue } from '../../core/theme/types';
import { extractStyleProps, useStyleProps } from '../../core/utils/spacing';
import { Icon } from '../Icon';
import { RollingNumber, formatRollingValue } from '../RollingNumber';
import { Skeleton } from '../Skeleton';
import { Text } from '../Text';
import { COUNTDOWN_MINUTE, describeCountdown, formatCountdown } from './formatCountdown';
import type {
  StatAlign,
  StatCountdownProps,
  StatDescriptionProps,
  StatDiffProps,
  StatLabelProps,
  StatProps,
  StatSize,
  StatValueFormatProps,
  StatValueProps,
} from './types';

interface StatMetrics {
  /** Font size of the label. */
  label: SizeValue;
  /** Font size of the value. */
  value: SizeValue;
  /** Font size of the diff and description. */
  detail: SizeValue;
  /** Vertical gap between the rows. */
  gap: number;
}

const METRICS: Record<StatSize, StatMetrics> = {
  sm: { label: 'sm', value: '2xl', detail: 'xs', gap: 2 },
  md: { label: 'md', value: 28, detail: 'sm', gap: 4 },
  lg: { label: 'lg', value: 36, detail: 'md', gap: 6 },
};

interface StatContextValue {
  size: StatSize;
  align: StatAlign;
  loading: boolean;
}

const StatContext = createContext<StatContextValue>({ size: 'md', align: 'start', loading: false });

const styles = StyleSheet.create({
  root: { flexDirection: 'column' },
  row: { flexDirection: 'row', alignItems: 'center' },
  // Web only: invisible but still read by screen readers (the "sr-only" recipe).
  srOnly: { position: 'absolute', width: 1, height: 1, margin: -1, overflow: 'hidden', opacity: 0 },
});

const ALIGN_SELF = { start: 'flex-start', center: 'center', end: 'flex-end' } as const;
const TEXT_ALIGN = { start: 'left', center: 'center', end: 'right' } as const;

const defaultDiffFormat = (diff: number) => `${formatRollingValue(Math.abs(diff), { decimalScale: 2 })}%`;

/** The displayed text of a value: numbers formatted, strings as given, wrapped in prefix/suffix. */
function formatStatValue(value: number | string, format: StatValueFormatProps): string {
  const { prefix = '', suffix = '', decimalScale, fixedDecimalScale, thousandSeparator } = format;
  const body =
    typeof value === 'number'
      ? formatRollingValue(value, { decimalScale, fixedDecimalScale, thousandSeparator })
      : value;
  return `${prefix}${body}${suffix}`;
}

/** "up 12% vs last month" — the diff as a phrase, since the arrow and color are not announced. */
type Translate = ReturnType<typeof useI18n>['t'];

function describeDiff(diff: number, formatted: string, label: React.ReactNode, t: Translate): string {
  const change = diff > 0 ? t('plocks.trend_up', { value: formatted }) : diff < 0 ? t('plocks.trend_down', { value: formatted }) : formatted;
  const tail = typeof label === 'string' || typeof label === 'number' ? ` ${label}` : '';
  return `${change}${tail}`;
}

const isText = (node: React.ReactNode): node is string | number =>
  typeof node === 'string' || typeof node === 'number';

/** The name of the metric. */
export const StatLabel = factory<{ props: StatLabelProps; ref: RNText }>((props, ref) => {
  const { children, style, ...rest } = props;
  const { size, align, loading } = useContext(StatContext);
  const theme = useTheme();
  const metrics = METRICS[size];
  if (loading) {
    return <Skeleton w={88} h={Math.round(resolveLineHeight(theme, metrics.label))} radius="sm" style={{ alignSelf: ALIGN_SELF[align] }} />;
  }
  return (
    <Text ref={ref} size={metrics.label} c="secondary" fw="medium" ta={TEXT_ALIGN[align]} {...rest} style={style}>
      {children}
    </Text>
  );
}, { displayName: 'Stat.Label' });

/** The metric itself: a formatted number (optionally rolling) or any text. */
export const StatValue = factory<{ props: StatValueProps; ref: RNText }>((props, ref) => {
  const {
    value,
    children,
    prefix,
    suffix,
    decimalScale,
    fixedDecimalScale,
    thousandSeparator,
    animate = false,
    style,
    ...rest
  } = props;
  const { size, align, loading } = useContext(StatContext);
  const theme = useTheme();
  const metrics = METRICS[size];
  const { styleProps, otherProps } = extractStyleProps(rest);

  if (loading) {
    const lineHeight = Math.round(resolveLineHeight(theme, metrics.value));
    return <Skeleton w={Math.round(resolveFontSize(theme, metrics.value) * 4)} h={lineHeight} radius="sm" style={{ alignSelf: ALIGN_SELF[align] }} />;
  }

  if (animate && typeof value === 'number') {
    return (
      <RollingNumber
        value={value}
        prefix={prefix}
        suffix={suffix}
        decimalScale={decimalScale}
        fixedDecimalScale={fixedDecimalScale}
        thousandSeparator={thousandSeparator}
        size={metrics.value}
        fw="bold"
        {...styleProps}
        testID={otherProps.testID}
        style={{ alignSelf: ALIGN_SELF[align] }}
        textStyle={style}
      />
    );
  }

  return (
    <Text ref={ref} size={metrics.value} fw="bold" ta={TEXT_ALIGN[align]} {...rest} style={style}>
      {value !== undefined
        ? formatStatValue(value, { prefix, suffix, decimalScale, fixedDecimalScale, thousandSeparator })
        : children}
    </Text>
  );
}, { displayName: 'Stat.Value' });

/** A trend against the previous period: arrow, percentage and an optional label. */
export const StatDiff = factory<{ props: StatDiffProps; ref: View }>((props, ref) => {
  const { styleProps, otherProps } = extractStyleProps(props);
  const { value, label, format = defaultDiffFormat, invert = false, accessibilityLabel, style, testID } = otherProps;
  const spacing = useStyleProps(styleProps);
  const { size, align, loading } = useContext(StatContext);
  const theme = useTheme();
  const { t } = useI18n();
  const metrics = METRICS[size];
  const fontSize = resolveFontSize(theme, metrics.detail);

  if (loading) {
    return <Skeleton w={Math.round(fontSize * 8)} h={Math.round(resolveLineHeight(theme, metrics.detail))} radius="sm" style={{ alignSelf: ALIGN_SELF[align] }} />;
  }

  const diff = Number.isFinite(value) ? value : 0;
  const good = invert ? diff < 0 : diff > 0;
  const color = diff === 0 ? theme.text.secondary : resolveTextColor(theme, good ? 'success' : 'error') ?? theme.text.primary;
  const formatted = format(diff);
  const spoken = accessibilityLabel ?? describeDiff(diff, formatted, label, t);

  const visual = (
    <>
      {diff !== 0 ? (
        <Icon name={diff > 0 ? 'arrowUp' : 'arrowDown'} size={fontSize} color={color} decorative />
      ) : null}
      <Text size={metrics.detail} c={color} fw="semibold">{formatted}</Text>
      {label != null && label !== '' ? (
        isText(label) ? <Text size={metrics.detail} c="muted">{label}</Text> : label
      ) : null}
    </>
  );

  return (
    <View
      ref={ref}
      testID={testID}
      style={[styles.row, { gap: 4, alignSelf: ALIGN_SELF[align] }, spacing, style]}
      // Native: one node announced as the phrase. Web reads the hidden text below.
      {...(isNative ? a11yProps({ accessible: true, label: spoken }) : null)}
    >
      {isWeb ? (
        <>
          <Text style={styles.srOnly} selectable={false}>{spoken}</Text>
          <View style={[styles.row, { gap: 4 }]} {...a11yProps({ hidden: true })}>{visual}</View>
        </>
      ) : visual}
    </View>
  );
}, { displayName: 'Stat.Diff' });

/** Supporting text under the value. */
export const StatDescription = factory<{ props: StatDescriptionProps; ref: RNText }>((props, ref) => {
  const { children, style, ...rest } = props;
  const { size, align, loading } = useContext(StatContext);
  const theme = useTheme();
  const metrics = METRICS[size];
  if (loading) {
    return <Skeleton w={132} h={Math.round(resolveLineHeight(theme, metrics.detail))} radius="sm" style={{ alignSelf: ALIGN_SELF[align] }} />;
  }
  return (
    <Text ref={ref} size={metrics.detail} c="muted" ta={TEXT_ALIGN[align]} {...rest} style={style}>
      {children}
    </Text>
  );
}, { displayName: 'Stat.Description' });

const TABULAR: TextStyle = { fontVariant: ['tabular-nums'] };

/** A label and a live countdown to a date, or through a duration. */
export const StatCountdown = factory<{ props: StatCountdownProps; ref: View }>((props, ref) => {
  const { styleProps, otherProps } = extractStyleProps(props);
  const {
    label,
    targetDate,
    duration,
    format = 'dd:hh:mm:ss',
    interval = 1000,
    autoStart = true,
    onComplete,
    completedLabel,
    getAccessibilityLabel,
    accessibilityLabel,
    valueStyle,
    style,
    testID,
  } = otherProps;
  const spacing = useStyleProps(styleProps);
  const { size, align } = useContext(StatContext);
  const metrics = METRICS[size];
  const { count, completed } = useCountdown({ targetDate, countStart: duration, interval, autoStart, onComplete });
  const { t } = useI18n();

  const hasLabel = label != null && label !== '';
  const showCompleted = completed && completedLabel != null && completedLabel !== '';
  const time = formatCountdown(count, format);

  // The announced text only changes when the whole-minute bucket does, so a
  // screen reader is not handed a new label every second.
  const minutes = Math.floor(count / COUNTDOWN_MINUTE);
  const spoken = useMemo(() => {
    if (accessibilityLabel !== undefined) return accessibilityLabel;
    const head = isText(label) ? String(label) : '';
    let tail = '';
    if (completed) {
      // Zeros read digit by digit say little; without a label of its own the end is named.
      tail = showCompleted ? (isText(completedLabel) ? String(completedLabel) : '') : t('plocks.countdown_complete');
    } else {
      const remaining = minutes * COUNTDOWN_MINUTE;
      tail = getAccessibilityLabel ? getAccessibilityLabel(splitDuration(remaining)) : describeCountdown(remaining, t);
    }
    return head && tail ? t('plocks.countdown_labelled', { label: head, time: tail }) : head || tail;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- getAccessibilityLabel is read when the minute changes, not on identity
  }, [accessibilityLabel, label, completed, showCompleted, completedLabel, minutes, t]);

  const visual = (
    <>
      {hasLabel ? (isText(label) ? <StatLabel>{label}</StatLabel> : label) : null}
      {showCompleted && !isText(completedLabel) ? completedLabel : (
        <StatValue testID={testID ? `${testID}-value` : undefined} style={[TABULAR, valueStyle]}>
          {showCompleted ? completedLabel : time}
        </StatValue>
      )}
    </>
  );
  const column = { gap: metrics.gap, alignItems: align === 'start' ? 'stretch' : ALIGN_SELF[align] } as const;

  return (
    <View
      ref={ref}
      testID={testID}
      style={[styles.root, column, spacing, style]}
      {...a11yProps({ role: 'timer' })}
      {...(isNative && spoken ? a11yProps({ accessible: true, label: spoken }) : null)}
    >
      {isWeb && spoken ? (
        <>
          <Text style={styles.srOnly} selectable={false}>{spoken}</Text>
          <View style={column} {...a11yProps({ hidden: true })}>{visual}</View>
        </>
      ) : visual}
    </View>
  );
}, { displayName: 'Stat.Countdown' });

const Root = factory<{ props: StatProps; ref: View }>((props, ref) => {
  const { styleProps, otherProps } = extractStyleProps(props);
  const {
    label,
    value,
    prefix,
    suffix,
    decimalScale,
    fixedDecimalScale,
    thousandSeparator,
    diff,
    diffLabel,
    diffFormat = defaultDiffFormat,
    invertDiff = false,
    icon,
    description,
    animate = false,
    loading = false,
    size = 'md',
    align = 'start',
    accessibilityLabel,
    children,
    style,
    testID,
  } = otherProps;
  const spacing = useStyleProps(styleProps);
  const metrics = METRICS[size] ?? METRICS.md;
  const { t } = useI18n();
  const context = useMemo<StatContextValue>(
    () => ({ size: METRICS[size] ? size : 'md', align, loading }),
    [size, align, loading]
  );

  const hasLabel = label != null && label !== '';
  const hasValue = value !== undefined;
  const hasDiff = typeof diff === 'number';
  const hasDescription = description != null && description !== '';
  const hasSummary = hasLabel || hasValue || hasDiff || hasDescription || icon != null;

  // "Revenue: $1,234, up 12% vs last month" — one sentence instead of four fragments.
  const spoken = useMemo(() => {
    if (accessibilityLabel !== undefined) return accessibilityLabel;
    if (!hasLabel && !hasValue) return undefined;
    const head = [
      isText(label) ? String(label) : undefined,
      hasValue ? formatStatValue(value, { prefix, suffix, decimalScale, fixedDecimalScale, thousandSeparator }) : undefined,
    ].filter((part) => part !== undefined && part !== '').join(': ');
    const tail = [
      hasDiff && Number.isFinite(diff) ? describeDiff(diff, diffFormat(diff), diffLabel, t) : undefined,
      isText(description) ? String(description) : undefined,
    ].filter((part) => part !== undefined && part !== '');
    return [head, ...tail].filter(Boolean).join(', ');
  }, [accessibilityLabel, hasLabel, hasValue, hasDiff, label, value, prefix, suffix, decimalScale, fixedDecimalScale, thousandSeparator, diff, diffFormat, diffLabel, description, t]);

  const parts = (
    <>
      {hasLabel || icon != null ? (
        <View style={[styles.row, { gap: 8, justifyContent: align === 'start' ? 'space-between' : ALIGN_SELF[align] }]}>
          {hasLabel ? (isText(label) ? <StatLabel>{label}</StatLabel> : label) : null}
          {icon}
        </View>
      ) : null}
      {hasValue ? (
        <StatValue
          value={value}
          prefix={prefix}
          suffix={suffix}
          decimalScale={decimalScale}
          fixedDecimalScale={fixedDecimalScale}
          thousandSeparator={thousandSeparator}
          animate={animate}
        />
      ) : null}
      {hasDiff ? <StatDiff value={diff} label={diffLabel} format={diffFormat} invert={invertDiff} /> : null}
      {hasDescription ? (isText(description) ? <StatDescription>{description}</StatDescription> : description) : null}
    </>
  );

  // With a sentence to announce, the parts are presentation: native collapses
  // them into one node, web hides them behind a visually hidden copy. Without
  // one (custom label nodes, compound children) the content speaks for itself.
  let summary: React.ReactNode = null;
  if (hasSummary) {
    const column = { gap: metrics.gap } as const;
    if (spoken === undefined) {
      summary = <View style={column}>{parts}</View>;
    } else if (isWeb) {
      summary = (
        <View style={column}>
          <Text style={styles.srOnly} selectable={false}>{spoken}</Text>
          <View style={column} {...a11yProps({ hidden: true })}>{parts}</View>
        </View>
      );
    } else {
      summary = <View style={column} {...a11yProps({ accessible: true, label: spoken })}>{parts}</View>;
    }
  }

  return (
    <StatContext.Provider value={context}>
      <View
        ref={ref}
        testID={testID}
        style={[styles.root, { gap: metrics.gap, alignItems: align === 'start' ? 'stretch' : ALIGN_SELF[align] }, spacing, style]}
        {...a11yProps({ role: 'group', busy: loading })}
      >
        {summary}
        {children}
      </View>
    </StatContext.Provider>
  );
}, { displayName: 'Stat' });

/**
 * A dashboard metric: label, value, trend and description. Use the props for
 * the standard layout, or the compound parts (`Stat.Label`, `Stat.Value`,
 * `Stat.Diff`, `Stat.Description`, `Stat.Countdown`) as children for a custom one.
 */
export const Stat = withStatics(Root, {
  Label: StatLabel,
  Value: StatValue,
  Diff: StatDiff,
  Description: StatDescription,
  Countdown: StatCountdown,
});
