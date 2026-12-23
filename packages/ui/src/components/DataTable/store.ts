import { downloadCsv } from './exportCsv';
import {
  applyColumnFilter,
  buildExport,
  getFullRows,
  getPageRows,
  orderColumns,
  validHidden,
  type RowPipelineInput,
} from './pipeline';
import { filterData, getValue, nextSort } from './utils';
import type {
  DataTableColumn,
  DataTableFilter,
  DataTableProps,
  DataTableRowId,
  DataTableSort,
  DataTableValue,
} from './types';

/** Everything a DataTable keeps track of while it is used, as plain serializable data. */
export interface DataTableState {
  /** Active sorts, primary first */
  sorting: DataTableSort[];
  /** Active column filters, at most one per column */
  columnFilters: DataTableFilter[];
  /** Global search text */
  globalFilter: string;
  /** Current page (1-based) and page size, or `null` when the store does not paginate */
  pagination: { page: number; pageSize: number } | null;
  /** Ids of the selected rows */
  rowSelection: DataTableRowId[];
  /** Ids of the rows whose detail is expanded */
  expandedRows: DataTableRowId[];
  /** Keys of the hidden columns */
  hiddenColumns: string[];
  /** Column keys in display order, or `null` for the order of `columns` */
  columnOrder: string[] | null;
  /** Column widths by key, layered over each column's own `width` */
  columnSizing: Record<string, number | string>;
  /** Pinned columns by key, or `null` to follow each column's own `sticky` */
  columnPinning: Record<string, 'left' | 'right'> | null;
  /** Key of the column rows are grouped by, or `null` */
  grouping: string | null;
  /** Keys of the groups toggled away from the table's `groupsDefaultExpanded` */
  toggledGroups: string[];
}

/** A distinct value of a column with the number of rows that hold it. */
export interface DataTableFacet {
  value: DataTableValue;
  count: number;
}

export interface DataTableStoreOptions<T = DataTableValue> {
  /**
   * Rows the derived getters work on. Optional when the store is passed to a
   * `<DataTable store>`, which reports its own `data`.
   */
  data?: T[];
  /** Column definitions; optional when a `<DataTable store>` reports its own. */
  columns?: DataTableColumn<T>[];
  /** Stable row id, as passed to the table */
  getRowId?: (row: T, index: number) => DataTableRowId;
  /** Per-row feature overrides, as passed to the table */
  rowFeatureToggle?: DataTableProps<T>['rowFeatureToggle'];
  /**
   * Server-side mode: `data` is the fetched page, so rows are not filtered, sorted or sliced
   * @default false
   */
  manualPagination?: boolean;
  /** Total row count in server-side mode */
  rowCount?: number;
  /** Starting values; anything left out starts empty */
  initialState?: Partial<DataTableState>;
  /** Called after every state change with the new state */
  onStateChange?: (state: DataTableState) => void;
  /**
   * File name `exportCsv` saves under
   * @default 'data.csv'
   */
  exportFileName?: string;
  /** Receives the CSV instead of the built-in web download (the only path on native) */
  onExport?: (csv: string, rows: T[]) => void;
}

/** What a mounted `<DataTable store>` tells its store about itself. */
export interface DataTableStoreTableConfig<T> extends Omit<DataTableStoreOptions<T>, 'initialState' | 'onStateChange'> {
  groupBy?: string;
  groupsDefaultExpanded?: boolean;
  allowMultipleExpanded?: boolean;
}

type Updater<V> = V | ((previous: V) => V);

export interface DataTableStore<T = DataTableValue> {
  // --- State ---
  /** The current state. A new object after every change; slices that did not change keep their identity. */
  getState: () => DataTableState;
  /** Merge a partial state (or the result of an updater) into the state */
  setState: (next: Partial<DataTableState> | ((state: DataTableState) => Partial<DataTableState>)) => void;
  /** Call `listener` after every change to the state or to the data; returns the unsubscribe function */
  subscribe: (listener: () => void) => () => void;
  /** Changes whenever the state, the data or the columns change. For `useSyncExternalStore`. */
  getSnapshot: () => object;
  /** Back to the initial state. The narrower `reset*` methods clear their slice instead. */
  reset: () => void;

  // --- Sorting ---
  getSorting: () => DataTableSort[];
  setSorting: (next: Updater<DataTableSort[]>) => void;
  /** Cycle a column through ascending → descending → unsorted, making it the primary sort */
  toggleSorting: (columnId: string) => void;
  resetSorting: () => void;

  // --- Column filters ---
  getColumnFilters: () => DataTableFilter[];
  getColumnFilter: (columnId: string) => DataTableFilter | undefined;
  getColumnFilterValue: (columnId: string) => DataTableValue;
  /** Set a column's filter (operator defaults to `contains`); an empty value clears it */
  setColumnFilter: (columnId: string, value: DataTableValue, operator?: DataTableFilter['operator']) => void;
  setColumnFilters: (next: Updater<DataTableFilter[]>) => void;
  resetColumnFilters: () => void;

  // --- Global search ---
  getGlobalFilter: () => string;
  setGlobalFilter: (value: string) => void;
  resetGlobalFilter: () => void;

  // --- Pagination ---
  getPagination: () => DataTableState['pagination'];
  /** Turn pagination on (or off with `null`) and set page and page size together */
  setPagination: (next: DataTableState['pagination']) => void;
  /** Current page, 1-based (1 when the store does not paginate) */
  getPage: () => number;
  setPage: (page: number) => void;
  getPageSize: () => number | undefined;
  /** Change the page size and go back to the first page */
  setPageSize: (pageSize: number) => void;
  getPageCount: () => number;
  nextPage: () => void;
  previousPage: () => void;

  // --- Selection ---
  getSelectedRowIds: () => DataTableRowId[];
  isRowSelected: (rowId: DataTableRowId) => boolean;
  setRowSelection: (next: Updater<DataTableRowId[]>) => void;
  resetRowSelection: () => void;
  /** Toggle one row, or force it with `selected` */
  toggleRow: (rowId: DataTableRowId, selected?: boolean) => void;
  /**
   * Select every selectable row of the current page (`'page'`, the header
   * checkbox's behaviour) or of every page (`'filtered'`); deselect them when
   * they are all selected already.
   */
  toggleAll: (scope?: 'page' | 'filtered') => void;
  /** The selected rows among the filtered rows */
  getSelectedRows: () => T[];

  // --- Expanded rows ---
  getExpandedRowIds: () => DataTableRowId[];
  setExpandedRows: (next: Updater<DataTableRowId[]>) => void;
  toggleRowExpanded: (rowId: DataTableRowId) => void;
  resetExpandedRows: () => void;

  // --- Columns ---
  getHiddenColumns: () => string[];
  setHiddenColumns: (next: Updater<string[]>) => void;
  isColumnVisible: (columnId: string) => boolean;
  /** Toggle one column, or force it with `visible`. The last visible column stays. */
  toggleColumnVisibility: (columnId: string, visible?: boolean) => void;
  resetColumnVisibility: () => void;
  getColumnOrder: () => string[] | null;
  setColumnOrder: (order: string[] | null) => void;
  getColumnSizing: () => DataTableState['columnSizing'];
  setColumnSizing: (next: Updater<DataTableState['columnSizing']>) => void;
  setColumnSize: (columnId: string, width: number | string | null) => void;
  getColumnPinning: () => DataTableState['columnPinning'];
  setColumnPinning: (next: DataTableState['columnPinning']) => void;
  setColumnPin: (columnId: string, side: 'left' | 'right' | null) => void;
  /** Show every column and drop the order, sizes and pins set through the store */
  resetColumns: () => void;

  // --- Grouping ---
  /** The column rows are grouped by: the store's, else the table's `groupBy` */
  getGrouping: () => string | null;
  setGrouping: (columnId: string | null) => void;
  isGroupExpanded: (groupKey: string) => boolean;
  toggleGroup: (groupKey: string) => void;
  resetGroups: () => void;

  // --- Derived ---
  /** The rows as given, before filtering and sorting */
  getData: () => T[];
  /** Every column, in display order */
  getColumns: () => DataTableColumn<T>[];
  /** The columns on screen, in display order */
  getVisibleColumns: () => DataTableColumn<T>[];
  /** Filtered and sorted rows of every page */
  getFilteredRows: () => T[];
  /** Number of rows that pass the filters (`rowCount` in server-side mode) */
  getFilteredRowCount: () => number;
  /** Rows of the current page */
  getPageRows: () => T[];
  /**
   * Distinct values of a column with their row counts, most frequent first,
   * among the rows that pass the search and every *other* column's filter.
   */
  getFacetedUniqueValues: (columnId: string) => DataTableFacet[];
  /**
   * Export the current view (filtered and sorted rows of every page, visible
   * columns) as CSV: handed to `onExport` when there is one, else downloaded on
   * web. Returns the CSV.
   */
  exportCsv: (options?: { fileName?: string }) => string;

  /** @internal A mounted table reports its props, and `null` when it unmounts. */
  _attach: (config: DataTableStoreTableConfig<T> | null) => void;
  /** @internal `useDataTable` reports its latest options. */
  _setOptions: (options: DataTableStoreOptions<T>) => void;
  /**
   * @internal The filtered and sorted rows for `input`, through the same cache
   * as `getFilteredRows`, so a mounted table and the store's derived getters
   * run the row pipeline once per change between them.
   */
  _getFullRows: (input: RowPipelineInput<T>) => T[];
}

const NO_ROWS: never[] = [];
const NO_COLUMNS: never[] = [];

export const EMPTY_DATA_TABLE_STATE: DataTableState = {
  sorting: [],
  columnFilters: [],
  globalFilter: '',
  pagination: null,
  rowSelection: [],
  expandedRows: [],
  hiddenColumns: [],
  columnOrder: null,
  columnSizing: {},
  columnPinning: null,
  grouping: null,
  toggledGroups: [],
};

const isPlainObject = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value) && Object.getPrototypeOf(value) === Object.prototype;

const sameEntries = (a: Record<string, unknown>, b: Record<string, unknown>, equal: (x: unknown, y: unknown) => boolean) => {
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every((key) => key in b && equal(a[key], b[key]));
};

/**
 * Equality for store slices and selected values: identical, or arrays / plain
 * objects whose entries are identical or themselves shallowly equal plain
 * objects (so a list of `{ column, value }` records compares by content).
 */
export function dataTableStateEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  const entry = (x: unknown, y: unknown) =>
    Object.is(x, y) || (isPlainObject(x) && isPlainObject(y) && sameEntries(x, y, Object.is));
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((item, i) => entry(item, b[i]));
  if (isPlainObject(a) && isPlainObject(b)) return sameEntries(a, b, entry);
  return false;
}

/** Remembers the last result of `compute` for as long as `deps` stay identical. */
function memoLast<R>() {
  let last: { deps: unknown[]; result: R } | null = null;
  return (deps: unknown[], compute: () => R): R => {
    if (last && last.deps.length === deps.length && last.deps.every((dep, i) => Object.is(dep, deps[i]))) return last.result;
    const result = compute();
    last = { deps, result };
    return result;
  };
}

const defaultGetRowId = (_row: unknown, index: number): DataTableRowId => index;

/**
 * A headless DataTable controller: the table's state with getters, setters and
 * derived values, outside React. Pass it to `<DataTable store>` to have the
 * table read and write through it, and to the `DataTable.*` toolbar blocks or
 * `useDataTableState` to build controls that live anywhere.
 */
export function createDataTableStore<T = DataTableValue>(initialOptions: DataTableStoreOptions<T> = {}): DataTableStore<T> {
  let options = initialOptions;
  let table: DataTableStoreTableConfig<T> | null = null;
  const initialState: DataTableState = { ...EMPTY_DATA_TABLE_STATE, ...initialOptions.initialState };
  let state = initialState;
  let snapshot: object = { state };
  const listeners = new Set<() => void>();

  const notify = () => {
    snapshot = { state };
    // A listener may unsubscribe (or subscribe) while being called.
    Array.from(listeners).forEach((listener) => listener());
  };

  /** A table's own props win over the hook's options. */
  const config = <K extends keyof DataTableStoreTableConfig<T>>(key: K): DataTableStoreTableConfig<T>[K] | undefined =>
    (table?.[key] ?? (options as DataTableStoreTableConfig<T>)[key]) as DataTableStoreTableConfig<T>[K] | undefined;
  const data = (): T[] => config('data') ?? NO_ROWS;
  const columns = (): DataTableColumn<T>[] => config('columns') ?? NO_COLUMNS;
  const manual = () => config('manualPagination') === true;
  const rowId = () => config('getRowId') ?? defaultGetRowId;

  const setState: DataTableStore<T>['setState'] = (next) => {
    const patch = typeof next === 'function' ? next(state) : next;
    let changed = false;
    const merged = { ...state };
    (Object.keys(patch) as Array<keyof DataTableState>).forEach((key) => {
      const value = patch[key];
      if (value === undefined || dataTableStateEqual(state[key], value)) return;
      (merged as Record<string, unknown>)[key] = value;
      changed = true;
    });
    if (!changed) return;
    state = merged;
    notify();
    options.onStateChange?.(state);
  };

  const update = <K extends keyof DataTableState>(key: K, next: Updater<DataTableState[K]>) => {
    const value = typeof next === 'function' ? (next as (previous: DataTableState[K]) => DataTableState[K])(state[key]) : next;
    setState({ [key]: value } as Partial<DataTableState>);
  };

  // --- Derived, memoized on the identities they are computed from ---
  const fullRowsMemo = memoLast<T[]>();
  const computeFullRows = (input: RowPipelineInput<T>): T[] =>
    fullRowsMemo(
      [
        input.data,
        input.columns,
        input.activeFilters,
        input.searchValue,
        input.sortBy,
        input.rowFeatureToggle,
        input.manualPagination,
      ],
      () => getFullRows(input)
    );
  const getFilteredRows = () =>
    computeFullRows({
      data: data(),
      columns: columns(),
      activeFilters: state.columnFilters,
      searchValue: state.globalFilter,
      sortBy: state.sorting,
      rowFeatureToggle: config('rowFeatureToggle'),
      manualPagination: manual(),
    });
  const getFilteredRowCount = () => (manual() ? config('rowCount') ?? data().length : getFilteredRows().length);
  const getGrouping = () => state.grouping ?? config('groupBy') ?? null;

  const pageRowsMemo = memoLast<T[]>();
  const getPageRowsNow = () => {
    const full = getFilteredRows();
    const grouping = getGrouping();
    return pageRowsMemo([full, data(), manual(), grouping, state.pagination], () =>
      getPageRows(full, data(), {
        manualPagination: manual(),
        groupBy: grouping,
        page: state.pagination?.page,
        pageSize: state.pagination?.pageSize,
      })
    );
  };

  const orderedMemo = memoLast<DataTableColumn<T>[]>();
  const getColumns = () => orderedMemo([columns(), state.columnOrder], () => orderColumns(columns(), state.columnOrder));
  const visibleMemo = memoLast<DataTableColumn<T>[]>();
  const getVisibleColumns = () => {
    const ordered = getColumns();
    return visibleMemo([ordered, columns(), state.hiddenColumns], () => {
      const hidden = new Set(validHidden(state.hiddenColumns, columns()));
      return ordered.filter((column) => !hidden.has(column.key));
    });
  };

  const facetMemos = new Map<string, ReturnType<typeof memoLast<DataTableFacet[]>>>();
  const getFacetedUniqueValues = (columnId: string): DataTableFacet[] => {
    let memo = facetMemos.get(columnId);
    if (!memo) {
      memo = memoLast<DataTableFacet[]>();
      facetMemos.set(columnId, memo);
    }
    return memo([data(), columns(), state.columnFilters, state.globalFilter, config('rowFeatureToggle'), manual()], () => {
      const column = columns().find((candidate) => candidate.key === columnId);
      if (!column) return [];
      const others = state.columnFilters.filter((filter) => filter.column !== columnId);
      const rows = manual() ? data() : filterData(data(), others, columns(), state.globalFilter, config('rowFeatureToggle'));
      const counts = new Map<DataTableValue, number>();
      rows.forEach((row) => {
        const value = getValue(row, column.accessor);
        if (value === null || value === undefined || value === '') return;
        // Dates are distinct objects; count them by their time.
        const key = value instanceof Date ? value.getTime() : value;
        counts.set(key, (counts.get(key) ?? 0) + 1);
      });
      const dates = column.dataType === 'date';
      return Array.from(counts, ([value, count]) => ({ value: dates && typeof value === 'number' ? new Date(value) : value, count }))
        .sort((a, b) => b.count - a.count || String(a.value).localeCompare(String(b.value)));
    });
  };

  /** Ids of the rows selection may touch, with the index `getRowId` and `rowFeatureToggle` saw in the table. */
  const selectableIds = (rows: T[]): DataTableRowId[] => {
    const toggle = config('rowFeatureToggle');
    const getId = rowId();
    return rows.flatMap((row, index) => (toggle?.(row, index)?.selectable === false ? [] : [getId(row, index)]));
  };

  const selectedRowsMemo = memoLast<T[]>();
  const getSelectedRows = (): T[] => {
    const full = getFilteredRows();
    const getId = rowId();
    return selectedRowsMemo([full, state.rowSelection, getId], () => {
      const selected = new Set(state.rowSelection);
      return full.filter((row, index) => selected.has(getId(row, index)));
    });
  };

  const getPageCount = () => (state.pagination ? Math.max(1, Math.ceil(getFilteredRowCount() / state.pagination.pageSize)) : 1);
  const setPage = (page: number) => {
    if (!state.pagination || !Number.isFinite(page)) return;
    update('pagination', { ...state.pagination, page: Math.max(1, Math.floor(page)) });
  };

  const setHiddenColumns: DataTableStore<T>['setHiddenColumns'] = (next) => {
    const value = typeof next === 'function' ? next(state.hiddenColumns) : next;
    // Without columns there is nothing to validate against yet.
    update('hiddenColumns', columns().length ? validHidden(value, columns()) : value);
  };

  return {
    getState: () => state,
    setState,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getSnapshot: () => snapshot,
    reset: () => setState(initialState),

    getSorting: () => state.sorting,
    setSorting: (next) => update('sorting', next),
    toggleSorting: (columnId) => update('sorting', nextSort(state.sorting, columnId)),
    resetSorting: () => update('sorting', []),

    getColumnFilters: () => state.columnFilters,
    getColumnFilter: (columnId) => state.columnFilters.find((filter) => filter.column === columnId),
    getColumnFilterValue: (columnId) => state.columnFilters.find((filter) => filter.column === columnId)?.value,
    setColumnFilter: (columnId, value, operator) =>
      update('columnFilters', applyColumnFilter(state.columnFilters, columnId, value, operator)),
    setColumnFilters: (next) => update('columnFilters', next),
    resetColumnFilters: () => update('columnFilters', []),

    getGlobalFilter: () => state.globalFilter,
    setGlobalFilter: (value) => update('globalFilter', value ?? ''),
    resetGlobalFilter: () => update('globalFilter', ''),

    getPagination: () => state.pagination,
    setPagination: (next) => update('pagination', next),
    getPage: () => state.pagination?.page ?? 1,
    setPage,
    getPageSize: () => state.pagination?.pageSize,
    setPageSize: (pageSize) => {
      if (!Number.isFinite(pageSize) || pageSize <= 0) return;
      if (state.pagination?.pageSize === pageSize) return;
      update('pagination', { page: 1, pageSize });
    },
    getPageCount,
    nextPage: () => setPage(Math.min(getPageCount(), (state.pagination?.page ?? 1) + 1)),
    previousPage: () => setPage((state.pagination?.page ?? 1) - 1),

    getSelectedRowIds: () => state.rowSelection,
    isRowSelected: (id) => state.rowSelection.includes(id),
    setRowSelection: (next) => update('rowSelection', next),
    resetRowSelection: () => update('rowSelection', []),
    toggleRow: (id, selected) => {
      const has = state.rowSelection.includes(id);
      const want = selected ?? !has;
      if (want === has) return;
      update('rowSelection', want ? [...state.rowSelection, id] : state.rowSelection.filter((other) => other !== id));
    },
    toggleAll: (scope = 'page') => {
      const ids = selectableIds(scope === 'filtered' ? getFilteredRows() : getPageRowsNow());
      if (ids.length === 0) return;
      const selected = new Set(state.rowSelection);
      if (ids.every((id) => selected.has(id))) {
        const remove = new Set(ids);
        update('rowSelection', state.rowSelection.filter((id) => !remove.has(id)));
      } else {
        update('rowSelection', [...state.rowSelection, ...ids.filter((id) => !selected.has(id))]);
      }
    },
    getSelectedRows,

    getExpandedRowIds: () => state.expandedRows,
    setExpandedRows: (next) => update('expandedRows', next),
    toggleRowExpanded: (id) =>
      update(
        'expandedRows',
        state.expandedRows.includes(id)
          ? state.expandedRows.filter((other) => other !== id)
          : config('allowMultipleExpanded') === false
            ? [id]
            : [...state.expandedRows, id]
      ),
    resetExpandedRows: () => update('expandedRows', []),

    getHiddenColumns: () => state.hiddenColumns,
    setHiddenColumns,
    isColumnVisible: (columnId) => !state.hiddenColumns.includes(columnId),
    toggleColumnVisibility: (columnId, visible) => {
      const hidden = state.hiddenColumns.includes(columnId);
      const show = visible ?? hidden;
      if (show === !hidden) return;
      setHiddenColumns(show ? state.hiddenColumns.filter((key) => key !== columnId) : [...state.hiddenColumns, columnId]);
    },
    resetColumnVisibility: () => update('hiddenColumns', []),
    getColumnOrder: () => state.columnOrder,
    setColumnOrder: (order) => update('columnOrder', order),
    getColumnSizing: () => state.columnSizing,
    setColumnSizing: (next) => update('columnSizing', next),
    setColumnSize: (columnId, width) => {
      const next = { ...state.columnSizing };
      if (width === null) delete next[columnId];
      else next[columnId] = width;
      update('columnSizing', next);
    },
    getColumnPinning: () => state.columnPinning,
    setColumnPinning: (next) => update('columnPinning', next),
    setColumnPin: (columnId, side) => {
      // Start from the columns' own `sticky` so pinning one column keeps the rest.
      const base: Record<string, 'left' | 'right'> = {};
      if (state.columnPinning) Object.assign(base, state.columnPinning);
      else columns().forEach((column) => { if (column.sticky) base[column.key] = column.sticky; });
      if (side) base[columnId] = side;
      else delete base[columnId];
      update('columnPinning', base);
    },
    resetColumns: () => setState({ hiddenColumns: [], columnOrder: null, columnSizing: {}, columnPinning: null }),

    getGrouping,
    setGrouping: (columnId) => update('grouping', columnId),
    isGroupExpanded: (groupKey) => {
      const toggled = state.toggledGroups.includes(groupKey);
      return config('groupsDefaultExpanded') === false ? toggled : !toggled;
    },
    toggleGroup: (groupKey) =>
      update(
        'toggledGroups',
        state.toggledGroups.includes(groupKey)
          ? state.toggledGroups.filter((key) => key !== groupKey)
          : [...state.toggledGroups, groupKey]
      ),
    resetGroups: () => update('toggledGroups', []),

    getData: data,
    getColumns,
    getVisibleColumns,
    getFilteredRows,
    getFilteredRowCount,
    getPageRows: getPageRowsNow,
    getFacetedUniqueValues,
    exportCsv: ({ fileName } = {}) => {
      const { csv, rows } = buildExport({
        data: data(),
        columns: columns(),
        visibleColumns: getVisibleColumns(),
        activeFilters: state.columnFilters,
        searchValue: state.globalFilter,
        sortBy: state.sorting,
        rowFeatureToggle: config('rowFeatureToggle'),
        manualPagination: manual(),
      });
      const onExport = config('onExport');
      if (onExport) onExport(csv, rows);
      else downloadCsv(csv, fileName ?? config('exportFileName') ?? 'data.csv');
      return csv;
    },

    _attach: (next) => {
      const changed = table?.data !== next?.data || table?.columns !== next?.columns
        || table?.rowCount !== next?.rowCount || table?.manualPagination !== next?.manualPagination;
      table = next;
      if (changed) notify();
    },
    _setOptions: (next) => {
      const changed = options.data !== next.data || options.columns !== next.columns
        || options.rowCount !== next.rowCount || options.manualPagination !== next.manualPagination;
      options = next;
      if (changed) notify();
    },
    _getFullRows: computeFullRows,
  };
}
