import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';

import { useIsomorphicLayoutEffect } from '../../core/hooks/useIsomorphicLayoutEffect';
import { useLatestCallback } from '../../core/hooks/useLatestCallback';
import type { ColumnLayoutControl, ColumnWidths, PinSide } from './hooks/useColumnLayout';
import { createDataTableStore, dataTableStateEqual, type DataTableState, type DataTableStore, type DataTableStoreOptions } from './store';
import type { DataTableFilter, DataTablePagination, DataTableProps, DataTableRowId, DataTableSort } from './types';

/**
 * Create a DataTable store that lives as long as the component. The same store
 * is returned on every render; `initialState` is read once, the other options
 * are kept up to date.
 *
 * @example
 * const table = useDataTable<User>({ initialState: { pagination: { page: 1, pageSize: 10 } } });
 * <DataTable.GlobalFilter store={table} />
 * <DataTable store={table} data={users} columns={columns} searchable={false} />
 */
export function useDataTable<T = unknown>(options: DataTableStoreOptions<T> = {}): DataTableStore<T> {
  const [store] = useState(() => createDataTableStore<T>(options));
  useIsomorphicLayoutEffect(() => {
    store._setOptions(options);
  });
  return store;
}

const identity = <T,>(state: DataTableState) => state as unknown as T;
const noopSubscribe = () => () => {};

/**
 * `useSyncExternalStore` over a selected part of a store (or over nothing when
 * there is no store): the previous value is handed back for as long as the
 * selection stays equal, so React bails out of the re-render.
 */
function useStoreSelection<T, Selected>(
  store: DataTableStore<T> | undefined,
  selector: (state: DataTableState, store: DataTableStore<T>) => Selected,
  isEqual: (a: Selected, b: Selected) => boolean
): Selected | null {
  const cache = useRef<{ snapshot: object; selector: unknown; value: Selected } | null>(null);
  const getSelected = useCallback(() => {
    if (!store) return null;
    const snapshot = store.getSnapshot();
    const previous = cache.current;
    if (previous && previous.snapshot === snapshot && previous.selector === selector) return previous.value;
    const next = selector(store.getState(), store);
    // Keep the previous reference when nothing changed, so React bails out.
    const value = previous && isEqual(previous.value, next) ? previous.value : next;
    cache.current = { snapshot, selector, value };
    return value;
  }, [store, selector, isEqual]);
  return useSyncExternalStore(store ? store.subscribe : noopSubscribe, getSelected, getSelected);
}

/**
 * Subscribe a component to part of a DataTable store. It re-renders only when
 * the selected value changes (compared shallowly, so selecting an array or a
 * small object is fine). The selector also receives the store, for derived
 * values such as `store.getFilteredRowCount()`; those are re-evaluated when the
 * table's data changes too.
 *
 * @example
 * const count = useDataTableState(table, (state) => state.rowSelection.length);
 * const shown = useDataTableState(table, (_state, store) => store.getFilteredRowCount());
 */
export function useDataTableState<T, Selected = DataTableState>(
  store: DataTableStore<T>,
  selector: (state: DataTableState, store: DataTableStore<T>) => Selected = identity,
  isEqual: (a: Selected, b: Selected) => boolean = dataTableStateEqual
): Selected {
  return useStoreSelection(store, selector, isEqual) as Selected;
}

// --- <DataTable store> bridge ------------------------------------------------------

const NO_ROW_IDS: DataTableRowId[] = [];
const NO_GROUP_KEYS: string[] = [];
/** `columnOrder: null` means "the order of `columns`", which the table spells as no order at all. */
const NO_COLUMN_ORDER: string[] = [];

/** What the table's own hooks need to keep state that has no controlled prop in the store. */
export interface DataTableStoreControl {
  columnLayout: ColumnLayoutControl;
  toggledGroups: { value: ReadonlySet<string>; get: () => ReadonlySet<string>; set: (next: ReadonlySet<string>) => void };
  /** The store's cached filter + sort step, shared with its derived getters. */
  getFullRows: DataTableStore<unknown>['_getFullRows'];
}

/**
 * Connects a table to its `store`: the store's state is handed to the table as
 * the controlled props it already understands, and the matching change
 * callbacks write back to the store (then call the app's own callback). Without
 * a store the props are returned untouched.
 *
 * The table subscribes to the slices it can show: expanded rows only count
 * when it has an `expandableRowRender`, group toggles only while it groups. A
 * change to any other slice re-renders the table component, but every slice
 * keeps its identity until it changes, so the row pipeline, the header, the
 * toolbar and the memoized rows only redo the work that depends on it.
 */
export function useDataTableStoreBridge<T>(props: DataTableProps<T>): {
  props: DataTableProps<T>;
  control: DataTableStoreControl | undefined;
} {
  const { store } = props;
  const expandable = !!props.expandableRowRender;
  const tableGroupBy = props.groupBy;
  const virtual = !!props.virtual;
  const selectShown = useCallback(
    (current: DataTableState): DataTableState => {
      const grouped = !!(current.grouping ?? tableGroupBy) && !virtual;
      if (expandable && grouped) return current;
      return {
        ...current,
        expandedRows: expandable ? current.expandedRows : NO_ROW_IDS,
        toggledGroups: grouped ? current.toggledGroups : NO_GROUP_KEYS,
      };
    },
    [expandable, tableGroupBy, virtual]
  );
  const state = useStoreSelection(store, selectShown, dataTableStateEqual);

  // The store learns the table's data and configuration for its derived getters.
  const paginationTotal = props.pagination?.total;
  useIsomorphicLayoutEffect(() => {
    if (!store) return;
    store._attach({
      data: props.data,
      columns: props.columns,
      getRowId: props.getRowId,
      rowFeatureToggle: props.rowFeatureToggle,
      manualPagination: props.manualPagination,
      rowCount: props.manualPagination ? paginationTotal : undefined,
      exportFileName: props.exportFileName,
      onExport: props.onExport,
      groupBy: props.groupBy,
      groupsDefaultExpanded: props.groupsDefaultExpanded,
      allowMultipleExpanded: props.allowMultipleExpanded,
    });
  });
  useEffect(() => {
    if (!store) return undefined;
    return () => store._attach(null);
  }, [store]);

  const onSortChange = useLatestCallback((sort: DataTableSort[]) => {
    store?.setSorting(sort);
    props.onSortChange?.(sort);
  });
  const onFilterChange = useLatestCallback((filters: DataTableFilter[]) => {
    store?.setColumnFilters(filters);
    props.onFilterChange?.(filters);
  });
  const onSearchChange = useLatestCallback((value: string) => {
    store?.setGlobalFilter(value);
    props.onSearchChange?.(value);
  });
  const onPaginationChange = useLatestCallback((pagination: DataTablePagination) => {
    store?.setPagination({ page: pagination.page, pageSize: pagination.pageSize });
    props.onPaginationChange?.(pagination);
  });
  const onSelectionChange = useLatestCallback((selected: DataTableRowId[]) => {
    store?.setRowSelection(selected);
    props.onSelectionChange?.(selected);
  });
  const onExpandedRowsChange = useLatestCallback((expanded: DataTableRowId[]) => {
    store?.setExpandedRows(expanded);
    props.onExpandedRowsChange?.(expanded);
  });
  const onColumnOrderChange = useLatestCallback((order: string[]) => {
    store?.setColumnOrder(order);
    props.onColumnOrderChange?.(order);
  });

  const storePagination = state?.pagination ?? null;
  const dataLength = props.data.length;
  const pagination = useMemo<DataTablePagination | undefined>(
    () => (storePagination ? { ...storePagination, total: paginationTotal ?? dataLength } : undefined),
    [storePagination, paginationTotal, dataLength]
  );

  // Widths and pins start from the columns' own `width` / `sticky`, as they do without a store.
  const { columns } = props;
  const sizing = state?.columnSizing;
  const columnWidths = useMemo<ColumnWidths>(() => {
    const widths: ColumnWidths = {};
    columns.forEach((column) => {
      if (column.width) widths[column.key] = column.width;
    });
    return { ...widths, ...sizing };
  }, [columns, sizing]);
  const pinning = state?.columnPinning;
  const pinnedColumns = useMemo<Record<string, PinSide>>(() => {
    if (pinning) return pinning;
    const pins: Record<string, PinSide> = {};
    columns.forEach((column) => {
      if (column.sticky) pins[column.key] = column.sticky;
    });
    return pins;
  }, [columns, pinning]);
  const toggled = state?.toggledGroups;
  const toggledGroups = useMemo<ReadonlySet<string>>(() => new Set(toggled), [toggled]);

  // Read in callbacks only (functional updates), never during render.
  const latest = useRef({ columnWidths, pinnedColumns, toggledGroups });
  useIsomorphicLayoutEffect(() => {
    latest.current = { columnWidths, pinnedColumns, toggledGroups };
  });

  const control = useMemo<DataTableStoreControl | undefined>(() => {
    if (!store || !state) return undefined;
    return {
      columnLayout: {
        hiddenColumns: { value: state.hiddenColumns, get: store.getHiddenColumns, set: store.setHiddenColumns },
        columnWidths: {
          value: columnWidths,
          get: () => ({ ...latest.current.columnWidths, ...store.getColumnSizing() }),
          set: store.setColumnSizing,
        },
        pinnedColumns: {
          value: pinnedColumns,
          get: () => store.getColumnPinning() ?? latest.current.pinnedColumns,
          set: store.setColumnPinning,
        },
      },
      toggledGroups: {
        value: toggledGroups,
        get: () => new Set(store.getState().toggledGroups),
        set: (next) => store.setState({ toggledGroups: Array.from(next) }),
      },
      getFullRows: store._getFullRows as DataTableStore<unknown>['_getFullRows'],
    };
  }, [store, state, columnWidths, pinnedColumns, toggledGroups]);

  const bridged = useMemo<DataTableProps<T>>(() => {
    if (!store || !state) return props;
    return {
      ...props,
      sortBy: state.sorting,
      onSortChange,
      filters: state.columnFilters,
      onFilterChange,
      searchValue: state.globalFilter,
      onSearchChange,
      selectedRows: state.rowSelection,
      onSelectionChange,
      expandedRows: state.expandedRows,
      onExpandedRowsChange,
      columnOrder: state.columnOrder ?? NO_COLUMN_ORDER,
      onColumnOrderChange,
      groupBy: state.grouping ?? props.groupBy,
      // The store paginates only once it has been given a page size.
      ...(pagination ? { pagination, onPaginationChange } : null),
    };
  }, [
    store,
    state,
    props,
    pagination,
    onSortChange,
    onFilterChange,
    onSearchChange,
    onPaginationChange,
    onSelectionChange,
    onExpandedRowsChange,
    onColumnOrderChange,
  ]);

  return { props: bridged, control };
}
