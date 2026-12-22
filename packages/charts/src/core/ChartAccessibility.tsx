import React, { useId, useMemo, useState } from 'react';
import { AccessibilityInfo, Platform, Pressable, Text, View } from 'react-native';
import { useChartTheme } from '../theme/ChartThemeContext';
import { describeChartRow, type ChartDataRow, type ChartAccessibilityOptions } from './accessibilityData';

export interface ChartAccessibilityProps extends ChartAccessibilityOptions {
  title: string;
  rows?: ChartDataRow[];
  /** Lazy source: large datasets are normalized only when the explorer is opened. */
  getRows?: () => ChartDataRow[];
}

/** A bounded data view shared by every public chart; works without a pointer. */
export function ChartAccessibility({ title, rows: suppliedRows, getRows, summary, labels, onSelect }: ChartAccessibilityProps) {
  const theme = useChartTheme();
  const id = useId();
  const [opened, setOpened] = useState(false);
  const [selected, setSelected] = useState(0);
  const rows = useMemo(() => suppliedRows ?? (opened ? getRows?.() ?? [] : []), [suppliedRows, opened, getRows]);
  const index = Math.min(selected, Math.max(0, rows.length - 1));
  const row = rows[index];
  const position = labels?.position?.(index + 1, rows.length) ?? `${index + 1} / ${rows.length}`;
  const textStyle = { color: theme.colors.textPrimary, fontSize: theme.fontSize.sm };
  const choose = (next: number) => {
    const target = Math.min(Math.max(next, 0), rows.length - 1);
    if (target < 0 || target === index) return;
    setSelected(target);
    onSelect?.(rows[target], target);
    if (Platform.OS !== 'web') AccessibilityInfo.announceForAccessibility(describeChartRow(rows[target]));
  };
  const keyboard = (event: { key: string; preventDefault(): void }) => {
    const next = ({ ArrowRight: index + 1, ArrowDown: index + 1, ArrowLeft: index - 1,
      ArrowUp: index - 1, Home: 0, End: rows.length - 1 } as Record<string, number>)[event.key];
    if (next !== undefined) { event.preventDefault(); choose(next); }
  };
  const button = (label: string, action: () => void, disabled = false) => (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled}
      accessibilityState={{ disabled }} onPress={action} style={{ padding: 8, minHeight: 44, flexShrink: 1, opacity: disabled ? 0.5 : 1 }}>
      <Text style={textStyle}>{label}</Text>
    </Pressable>
  );
  return (
    <View>
      <Text style={[textStyle, { position: 'absolute', width: 1, height: 1, overflow: 'hidden' }]}>
        {summary ?? (suppliedRows || opened ? `${title}. ${rows.length} data rows.` : title)}
      </Text>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: opened }}
        {...(Platform.OS === 'web' ? { 'aria-controls': id, 'aria-expanded': opened } : {})}
        onPress={() => setOpened(value => !value)} style={{ paddingVertical: 8, paddingHorizontal: 4 }}>
        <Text style={[textStyle, { textDecorationLine: 'underline' }]}>{opened ? labels?.hide ?? 'Hide data' : labels?.show ?? 'View data'}</Text>
      </Pressable>
      {opened && <View nativeID={id} {...(Platform.OS === 'web' ? { onKeyDown: keyboard } : {})}
        style={{ borderWidth: 1, borderColor: theme.colors.grid, borderRadius: theme.radius, padding: 8, backgroundColor: theme.colors.background }}>
        <Text accessibilityRole="header" style={textStyle}>{title} — {labels?.data ?? 'Data'}</Text>
        {!row ? <Text style={textStyle}>{labels?.empty ?? 'No data available'}</Text> : <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 4, alignItems: 'center', justifyContent: 'space-between' }}>
            {button(labels?.previous ?? 'Previous data point', () => choose(index - 1), index === 0)}
            <Text style={textStyle}>{position}</Text>
            {button(labels?.next ?? 'Next data point', () => choose(index + 1), index === rows.length - 1)}
          </View>
          <Text accessibilityLiveRegion="polite" {...(Platform.OS === 'web' ? { 'aria-live': 'polite', 'aria-atomic': true } : {})}
            style={textStyle}>{describeChartRow(row)}</Text>
          {Platform.OS === 'web' ? React.createElement('table', { 'aria-label': `${title} ${labels?.data ?? 'Data'}`, style: { width: '100%', color: theme.colors.textPrimary } },
            React.createElement('tbody', null, Object.entries(row.values).map(([key, value]) => React.createElement('tr', { key },
              React.createElement('th', { scope: 'row', style: { textAlign: 'start', padding: 4 } }, key),
              React.createElement('td', { style: { padding: 4 } }, String(value)))))) : null}
        </>}
      </View>}
    </View>
  );
}
