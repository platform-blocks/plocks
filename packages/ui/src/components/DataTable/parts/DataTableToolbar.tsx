import { useI18n } from '../../../core/i18n/I18nContext';
import React from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';

import { a11yProps } from '../../../core/accessibility/a11yProps';
import { useTheme } from '../../../core/theme/ThemeProvider';
import { resolveRadius, resolveSpacing } from '../../../core/theme/tokens';
import { Button } from '../../Button';
import { Flex } from '../../Flex';
import { Icon } from '../../Icon';
import { Popover } from '../../Popover';
import { Text } from '../../Text';
import type { DataTableBulkAction, DataTableColumn, DataTableFilter, DataTableRowId } from '../types';
import type { DataTableColors } from './shared';
import {
  ToolbarBulkActions,
  ToolbarColumnsButton,
  ToolbarColumnsPanel,
  ToolbarExportButton,
  ToolbarSearch,
  ToolbarSelectedCount,
} from './ToolbarControls';

export interface DataTableToolbarProps<T> {
  colors: DataTableColors;
  compact: boolean;
  data: T[];
  columns: DataTableColumn<T>[];
  selectedRows: DataTableRowId[];
  bulkActions: DataTableBulkAction<T>[];
  searchable: boolean;
  searchPlaceholder: string;
  searchValue: string;
  onSearchChange: (value: string) => void;
  activeFilters: DataTableFilter[];
  getColumnFilter: (columnKey: string) => DataTableFilter | undefined;
  onClearFilters: () => void;
  onRemoveFilter: (columnKey: string) => void;
  renderFilterControl: (column: DataTableColumn<T>, showOperators: boolean, autoFocus: boolean) => React.ReactNode;
  editMode: boolean;
  onEditModeChange?: (editMode: boolean) => void;
  exportable: boolean;
  onExport: () => void;
  showColumnVisibilityManager: boolean;
  hiddenSet: ReadonlySet<string>;
  setHiddenColumns: React.Dispatch<React.SetStateAction<string[]>>;
  onResetColumns: () => void;
}

function DataTableToolbarInner<T>({
  colors, compact, data, columns, selectedRows, bulkActions, searchable, searchPlaceholder,
  searchValue, onSearchChange, activeFilters, getColumnFilter, onClearFilters,
  onRemoveFilter, renderFilterControl, editMode, onEditModeChange, exportable,
  onExport, showColumnVisibilityManager, hiddenSet, setHiddenColumns, onResetColumns,
}: DataTableToolbarProps<T>) {
  const { t: translateBuiltin } = useI18n();
  const theme = useTheme();
  const space = (token: 'xs' | 'sm' | 'md') => {
    const value = resolveSpacing(theme, token);
    return typeof value === 'number' ? value : 0;
  };
  const filterableColumns = columns.filter((column) => column.filterable);
  const hasSecondaryActions = !!onEditModeChange || exportable || showColumnVisibilityManager;

  const columnsContent = (
    <ToolbarColumnsPanel<T>
      columns={columns}
      hiddenSet={hiddenSet}
      onReset={onResetColumns}
      onToggleColumn={(columnKey) => setHiddenColumns((previous) =>
        previous.includes(columnKey)
          ? previous.filter((key) => key !== columnKey)
          : [...previous, columnKey]
      )}
    />
  );

  const filtersControl = filterableColumns.length > 0 ? (
    <Popover position="bottom-end" offset={{ mainAxis: 8 }} w={compact ? 280 : 320} trapFocus>
      <Popover.Target>
        <Button variant="outline" size="sm" startSection={<Icon name="filter" size={14} decorative />}>
          {activeFilters.length ? translateBuiltin('plocks.filter_count', { count: activeFilters.length }) : translateBuiltin('plocks.filters')}
        </Button>
      </Popover.Target>
      <Popover.Dropdown>
        <Flex direction="column" gap={space('sm')} style={[styles.popoverBody, compact && styles.popoverBodyCompact]}>
          <Flex direction="row" justify="space-between" align="center">
            <Text variant="small" textRole="panelTitle">{translateBuiltin('plocks.filters')}</Text>
            {activeFilters.length > 0 && (
              <Button variant="ghost" size="xs" onPress={onClearFilters}>{translateBuiltin('plocks.clear_all')}</Button>
            )}
          </Flex>
          {activeFilters.map((filter) => {
            const column = columns.find((candidate) => candidate.key === filter.column);
            const name = typeof column?.header === 'string' ? column.header : filter.column;
            return (
              <View
                key={filter.column}
                style={[
                  styles.chip,
                  { backgroundColor: colors.selectedBg, paddingHorizontal: space('sm'), paddingVertical: space('xs'),
                    borderRadius: resolveRadius(theme, 'sm'), gap: space('xs') },
                ]}
              >
                <Text variant="small" style={{ color: colors.text }}>
                  {name}: {filter.operator} "{String(filter.value)}"
                </Text>
                <Pressable
                  onPress={() => onRemoveFilter(filter.column)}
                  {...a11yProps({ role: 'button', label: translateBuiltin('plocks.remove_filter', { name }) })}
                  hitSlop={8}
                  style={styles.chipRemove}
                >
                  <Icon name="x" size={12} color={colors.accent} decorative />
                </Pressable>
              </View>
            );
          })}
          {filterableColumns.map((column) => (
            <View key={column.key}>{renderFilterControl(column, false, false)}</View>
          ))}
        </Flex>
      </Popover.Dropdown>
    </Popover>
  ) : null;

  const editControl = onEditModeChange ? (
    <Button variant={editMode ? 'filled' : 'outline'} size="sm" onPress={() => onEditModeChange(!editMode)}>
      {editMode ? translateBuiltin('plocks.exit_edit') : translateBuiltin('plocks.edit')}
    </Button>
  ) : null;
  const exportControl = exportable ? <ToolbarExportButton onExport={onExport} /> : null;

  return (
    <View style={[styles.toolbar, compact && styles.toolbarCompact, { padding: space('md'), borderBottomColor: colors.hairline }]}>
      {searchable && (
        <ToolbarSearch
          placeholder={searchPlaceholder}
          value={searchValue}
          onChange={onSearchChange}
          style={[styles.searchInput, compact && styles.searchInputCompact]}
        />
      )}
      <View style={[styles.actions, compact && styles.actionsCompact]}>
        {selectedRows.length > 0 && <ToolbarSelectedCount count={selectedRows.length} />}
        {filtersControl}
        {!compact && editControl}
        {!compact && exportControl}
        {!compact && showColumnVisibilityManager && <ToolbarColumnsButton>{columnsContent}</ToolbarColumnsButton>}
        {compact && hasSecondaryActions && (
          <Popover position="bottom-end" offset={{ mainAxis: 8 }} w={280} trapFocus>
            <Popover.Target>
              <Button variant="outline" size="sm" startSection={<Icon name="dots" size={14} decorative />}>
                {translateBuiltin('plocks.more')}</Button>
            </Popover.Target>
            <Popover.Dropdown>
              <View style={styles.moreBody}>
                {editControl}
                {exportControl}
                {showColumnVisibilityManager && columnsContent}
              </View>
            </Popover.Dropdown>
          </Popover>
        )}
      </View>
      {selectedRows.length > 0 && bulkActions.length > 0 && (
        <ScrollView horizontal style={styles.bulkRow} contentContainerStyle={styles.bulkContent}>
          <ToolbarBulkActions<T> bulkActions={bulkActions} selectedRows={selectedRows} data={data} />
        </ScrollView>
      )}
    </View>
  );
}

/**
 * Search remains visible; secondary controls adapt to the table's own width.
 * Memoized: it re-renders for what it shows (search text, filters, selection,
 * column visibility), not for sorting, paging, expansion or column widths.
 */
export const DataTableToolbar = React.memo(DataTableToolbarInner) as typeof DataTableToolbarInner;

const styles = StyleSheet.create({
  actions: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'flex-end' },
  actionsCompact: { justifyContent: 'space-between', width: '100%' },
  bulkContent: { gap: 8 },
  bulkRow: { width: '100%' },
  chip: { alignItems: 'center', flexDirection: 'row' },
  chipRemove: { alignItems: 'center', justifyContent: 'center', minHeight: 24, minWidth: 24 },
  moreBody: { gap: 8, padding: 8 },
  popoverBody: { width: 320 },
  popoverBodyCompact: { width: 260 },
  searchInput: { flexGrow: 1, minWidth: 180, maxWidth: 360 },
  searchInputCompact: { maxWidth: undefined, width: '100%' },
  toolbar: { alignItems: 'center', borderBottomWidth: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 8, justifyContent: 'space-between' },
  toolbarCompact: { alignItems: 'stretch', flexDirection: 'column' },
});
