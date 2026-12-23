import React, { useMemo } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { useI18n } from '../../core/i18n/I18nContext';
import { Button } from '../Button';
import {
  ToolbarBulkActions,
  ToolbarColumnsButton,
  ToolbarColumnsPanel,
  ToolbarExportButton,
  ToolbarSearch,
  ToolbarSelectedCount,
} from './parts/ToolbarControls';
import type { DataTableStore } from './store';
import type { DataTableBulkAction, DataTableRowId } from './types';
import { useDataTableState } from './useDataTable';

/**
 * Toolbar building blocks that work from a `useDataTable` store, so they can
 * sit anywhere — above the table, in a page header, in a side panel. Each one
 * subscribes to just the state it shows.
 */

export interface DataTableGlobalFilterProps<T = unknown> {
  /** The store of the table to search */
  store: DataTableStore<T>;
  /** Placeholder text. Defaults to the localized "Search…". */
  placeholder?: string;
  /** Style of the input */
  style?: StyleProp<ViewStyle>;
}

/** Search field bound to the store's global filter. */
export function DataTableGlobalFilter<T>({ store, placeholder, style }: DataTableGlobalFilterProps<T>) {
  const { t: translateBuiltin } = useI18n();
  const value = useDataTableState(store, (state) => state.globalFilter);
  return (
    <ToolbarSearch
      value={value}
      onChange={store.setGlobalFilter}
      placeholder={placeholder ?? translateBuiltin('plocks.search_placeholder')}
      style={style}
    />
  );
}

export interface DataTableColumnVisibilityToggleProps<T = unknown> {
  /** The store of the table whose columns to show and hide */
  store: DataTableStore<T>;
  /** Button label. Defaults to the localized "Columns". */
  label?: React.ReactNode;
}

/** "Columns" button with a checkbox per column; the last visible column cannot be hidden. */
export function DataTableColumnVisibilityToggle<T>({ store, label }: DataTableColumnVisibilityToggleProps<T>) {
  const columns = useDataTableState(store, (_state, s) => s.getColumns());
  const hidden = useDataTableState(store, (state) => state.hiddenColumns);
  const hiddenSet = useMemo<ReadonlySet<string>>(() => new Set(hidden), [hidden]);
  return (
    <ToolbarColumnsButton label={label}>
      <ToolbarColumnsPanel
        columns={columns}
        hiddenSet={hiddenSet}
        onToggleColumn={(columnKey) => store.toggleColumnVisibility(columnKey)}
        onReset={store.resetColumns}
      />
    </ToolbarColumnsButton>
  );
}

export interface DataTableExportButtonProps<T = unknown> {
  /** The store of the table to export */
  store: DataTableStore<T>;
  /**
   * Name of the downloaded file
   * @default the table's `exportFileName`, else 'data.csv'
   */
  fileName?: string;
  /** Button label. Defaults to the localized "Export". */
  label?: React.ReactNode;
}

/**
 * Exports the table's current view (filtered and sorted rows of every page,
 * visible columns) as CSV: a download on web, or the table's `onExport`.
 */
export function DataTableExportButton<T>({ store, fileName, label }: DataTableExportButtonProps<T>) {
  return <ToolbarExportButton label={label} onExport={() => store.exportCsv({ fileName })} />;
}

/** What `DataTable.SelectionBar` hands to a render-function child. */
export interface DataTableSelectionBarContext<T = unknown> {
  /** Ids of the selected rows */
  selectedRowIds: DataTableRowId[];
  /** The selected rows among the filtered rows */
  selectedRows: T[];
  /** Deselect everything */
  clear: () => void;
}

export interface DataTableSelectionBarProps<T = unknown> {
  /** The store of the table whose selection to show */
  store: DataTableStore<T>;
  /** Bulk actions for the selection: nodes, or a function of the selection */
  children?: React.ReactNode | ((context: DataTableSelectionBarContext<T>) => React.ReactNode);
  /** Bulk actions rendered as buttons, as the table's own `bulkActions` */
  bulkActions?: DataTableBulkAction<T>[];
  /**
   * Show a "Clear selection" button
   * @default true
   */
  withClear?: boolean;
  /** Style of the bar */
  style?: StyleProp<ViewStyle>;
  /** Test id of the bar */
  testID?: string;
}

/** A bar with the selection count and bulk actions, rendered only while rows are selected. */
export function DataTableSelectionBar<T>({
  store,
  children,
  bulkActions,
  withClear = true,
  style,
  testID,
}: DataTableSelectionBarProps<T>) {
  const { t: translateBuiltin } = useI18n();
  const selectedRowIds = useDataTableState(store, (state) => state.rowSelection);
  if (selectedRowIds.length === 0) return null;
  return (
    <View style={[styles.selectionBar, style]} testID={testID}>
      <ToolbarSelectedCount count={selectedRowIds.length} />
      {typeof children === 'function'
        ? children({ selectedRowIds, selectedRows: store.getSelectedRows(), clear: store.resetRowSelection })
        : children}
      {bulkActions && bulkActions.length > 0 && (
        <ToolbarBulkActions<T> bulkActions={bulkActions} selectedRows={selectedRowIds} data={store.getData()} />
      )}
      {withClear && (
        <Button variant="ghost" size="sm" onPress={store.resetRowSelection}>
          {translateBuiltin('plocks.clear_selection')}
        </Button>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  selectionBar: { alignItems: 'center', flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
});
