import React, { useMemo, useState } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';
import { Button, Text, useTheme } from '@plocks/ui';
import { diffChars, diffWordsWithSpace } from 'diff';
import { compareLines, type DiffRow } from './model';

export interface DiffProps {
  previousValue: string;
  currentValue: string;
  mode?: 'unified' | 'split';
  granularity?: 'line' | 'word' | 'character';
  /** Unchanged lines to retain on either side of a change. Defaults to all. */
  contextLines?: number;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

export function Diff({
  previousValue,
  currentValue,
  mode = 'unified',
  granularity = 'line',
  contextLines = Infinity,
  ...viewProps
}: DiffProps) {
  const theme = useTheme();
  const rows = useMemo(() => compareLines(previousValue, currentValue), [previousValue, currentValue]);
  const [expanded, setExpanded] = useState<ReadonlySet<number>>(new Set());
  const [lastRows, setLastRows] = useState(rows);
  if (lastRows !== rows) {
    setLastRows(rows);
    setExpanded(new Set());
  }
  function cell(row: DiffRow, side: 'left' | 'right', key: string) {
    const line = row[side];
    if (!line) return <View key={key} style={{ flex: 1 }} />;
    const marker = row.changed ? (side === 'left' ? '−' : '+') : ' ';
    const text = line.text.replace(/\r?\n$/, '');
    const parts =
      row.changed && row.left && row.right && granularity !== 'line'
        ? (granularity === 'word' ? diffWordsWithSpace : diffChars)(
            row.left.text.replace(/\r?\n$/, ''),
            row.right.text.replace(/\r?\n$/, ''),
          )
        : undefined;
    return (
      <View
        key={key}
        style={{
          flex: mode === 'split' ? 1 : undefined,
          minWidth: 0,
          padding: 4,
          backgroundColor: row.changed
            ? theme.colors[side === 'left' ? 'error' : 'success'][theme.colorScheme === 'dark' ? 9 : 0]
            : undefined,
        }}
      >
        <Text selectable ff="monospace" size="sm">
          {line.number} {marker}{' '}
          {parts
            ? parts
                .filter((part) => !(side === 'left' ? part.added : part.removed))
                .map((part, i) => (
                  <Text key={i} ff="monospace" size="sm" fw={part.added || part.removed ? 'bold' : undefined}>
                    {part.value}
                  </Text>
                ))
            : text}
          {row.changed && !line.text.endsWith('\n') ? ' ⏎̸' : ''}
        </Text>
      </View>
    );
  }
  function renderRow(row: DiffRow, index: number) {
    if (mode === 'split')
      return (
        <View key={index} style={{ flexDirection: 'row' }}>
          {cell(row, 'left', 'left')}
          {cell(row, 'right', 'right')}
        </View>
      );
    return cell(row, 'right', String(index));
  }
  const content: React.ReactNode[] = [];
  const context = Math.max(0, Math.floor(contextLines));
  for (let i = 0; i < rows.length;) {
    if (rows[i].changed) {
      const start = i;
      while (i < rows.length && rows[i].changed) i++;
      if (mode === 'split') {
        for (let j = start; j < i; j++) content.push(renderRow(rows[j], j));
      } else {
        // In a unified hunk all removed lines precede all added lines.
        for (const side of ['left', 'right'] as const) {
          for (let j = start; j < i; j++) {
            if (rows[j][side]) content.push(cell(rows[j], side, side + j));
          }
        }
      }
      continue;
    }
    const start = i;
    while (i < rows.length && !rows[i].changed) i++;
    const firstHidden = start === 0 ? start : Math.min(i, start + context);
    const afterHidden = i === rows.length ? i : Math.max(start, i - context);
    for (let j = start; j < i; j++) {
      if (Number.isFinite(context) && j >= firstHidden && j < afterHidden && !expanded.has(start)) {
        content.push(
          <Button
            key={'expand' + start}
            variant="subtle"
            onPress={() => setExpanded((old) => new Set(old).add(start))}
          >
            {'Show ' +
              (afterHidden - firstHidden) +
              (afterHidden - firstHidden === 1 ? ' unchanged line' : ' unchanged lines')}
          </Button>,
        );
        j = afterHidden - 1;
      } else content.push(renderRow(rows[j], j));
    }
  }
  return <View {...viewProps}>{content}</View>;
}
