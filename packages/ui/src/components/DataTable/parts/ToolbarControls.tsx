import React from 'react';
import { ScrollView, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useI18n } from '../../../core/i18n/I18nContext';
import { Button } from '../../Button';
import { Checkbox } from '../../Checkbox';
import { Icon } from '../../Icon';
import { Input } from '../../Input';
import { Popover } from '../../Popover';
import { Text } from '../../Text';
import type { DataTableBulkAction, DataTableColumn, DataTableRowId } from '../types';

/**
 * The toolbar's controls as stand-alone pieces. The built-in toolbar lays them
 * out; the `DataTable.*` blocks connect the same pieces to a store.
 */

export interface ToolbarSearchProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  style?: StyleProp<ViewStyle>;
}

/** Global search field. */
export function ToolbarSearch({ value, onChange, placeholder, style }: ToolbarSearchProps) {
  const { t: translateBuiltin } = useI18n();
  return (
    <Input
      placeholder={placeholder}
      value={value}
      onChangeText={onChange}
      startSection={<Icon name="search" size={16} decorative />}
      size="sm"
      accessibilityLabel={translateBuiltin('plocks.search')}
      style={style}
    />
  );
}

export interface ToolbarColumnsPanelProps<T> {
  columns: DataTableColumn<T>[];
  hiddenSet: ReadonlySet<string>;
  onToggleColumn: (columnKey: string) => void;
  onReset: () => void;
}

/** Checkbox list of every column; the last visible one cannot be hidden. */
export function ToolbarColumnsPanel<T>({ columns, hiddenSet, onToggleColumn, onReset }: ToolbarColumnsPanelProps<T>) {
  const { t: translateBuiltin } = useI18n();
  const visibleCount = columns.length - columns.filter((column) => hiddenSet.has(column.key)).length;
  return (
    <View style={styles.columnsBody}>
      <View style={styles.columnsHeading}>
        <Text variant="small" fw="semibold">{translateBuiltin('plocks.columns')}</Text>
        <Button size="xs" variant="ghost" onPress={onReset}>{translateBuiltin('plocks.reset_columns')}</Button>
      </View>
      <ScrollView style={styles.columnsList}>
        {columns.map((column) => {
          const checked = !hiddenSet.has(column.key);
          return (
            <Checkbox
              key={column.key}
              label={column.header}
              checked={checked}
              disabled={checked && visibleCount <= 1}
              onChange={() => onToggleColumn(column.key)}
              style={styles.columnsCheckbox}
            />
          );
        })}
      </ScrollView>
    </View>
  );
}

/** "Columns" button that opens `children` (the columns panel) in a popover. */
export function ToolbarColumnsButton({ children, label }: { children: React.ReactNode; label?: React.ReactNode }) {
  const { t: translateBuiltin } = useI18n();
  return (
    <Popover position="bottom-end" offset={{ mainAxis: 8 }} w={280} trapFocus>
      <Popover.Target>
        <Button variant="outline" size="sm" startSection={<Icon name="eye" size={14} decorative />}>
          {label ?? translateBuiltin('plocks.columns')}</Button>
      </Popover.Target>
      <Popover.Dropdown>{children}</Popover.Dropdown>
    </Popover>
  );
}

/** CSV export button. */
export function ToolbarExportButton({ onExport, label }: { onExport: () => void; label?: React.ReactNode }) {
  const { t: translateBuiltin } = useI18n();
  return (
    <Button variant="outline" size="sm" startSection={<Icon name="download" size={14} decorative />}
      onPress={onExport} accessibilityLabel={translateBuiltin('plocks.export_as_csv')}>
      {label ?? translateBuiltin('plocks.export')}</Button>
  );
}

/** "N selected" caption. */
export function ToolbarSelectedCount({ count }: { count: number }) {
  const { t: translateBuiltin } = useI18n();
  return <Text variant="small" c="muted">{translateBuiltin('plocks.selected', { count })}</Text>;
}

/** One button per bulk action, each handed the selected ids and the data. */
export function ToolbarBulkActions<T>({
  bulkActions,
  selectedRows,
  data,
}: {
  bulkActions: DataTableBulkAction<T>[];
  selectedRows: DataTableRowId[];
  data: T[];
}) {
  return (
    <>
      {bulkActions.map((action) => (
        <Button key={action.key} variant="outline" size="sm" startSection={action.icon}
          onPress={() => action.action(selectedRows, data)}>
          {action.label}
        </Button>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  columnsBody: { maxHeight: 300, padding: 8, width: 260 },
  columnsCheckbox: { marginBottom: 4 },
  columnsHeading: { alignItems: 'center', flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  columnsList: { maxHeight: 220 },
});
