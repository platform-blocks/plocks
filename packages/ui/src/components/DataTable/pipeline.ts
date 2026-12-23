import { buildCsv, filterData, sortData } from './utils';
import type { DataTableColumn, DataTableFilter, DataTableProps, DataTableRowFeatures, DataTableSort } from './types';

/**
 * DataTable's row and column pipeline as pure functions, shared by the table's
 * own hooks and by the headless store (`useDataTable`) so both always agree on
 * which rows and columns are in view.
 */

export interface RowPipelineInput<T> {
  data: T[];
  columns: DataTableColumn<T>[];
  activeFilters: DataTableFilter[];
  searchValue: string;
  sortBy: DataTableSort[];
  rowFeatureToggle?: DataTableProps<T>['rowFeatureToggle'];
  manualPagination: boolean;
}

/**
 * Filtered + sorted rows across all pages. Rows marked `sortable: false` keep
 * their order after the sorted rows. In manual (server) mode the data is
 * returned as given.
 */
export function getFullRows<T>({
  data,
  columns,
  activeFilters,
  searchValue,
  sortBy,
  rowFeatureToggle,
  manualPagination,
}: RowPipelineInput<T>): T[] {
  if (manualPagination) return data;

  const filtered = filterData(data, activeFilters, columns, searchValue, rowFeatureToggle);

  if (!rowFeatureToggle) return sortData(filtered, sortBy, columns);

  // Sort only rows permitting it; rows opting out keep their relative order after the sorted portion.
  const sortable: T[] = [];
  const fixed: T[] = [];
  filtered.forEach((row, i) => {
    const features: DataTableRowFeatures = rowFeatureToggle?.(row, i) || {};
    if (features.sortable === false) fixed.push(row);
    else sortable.push(row);
  });

  const sortedPortion = sortBy.length ? sortData(sortable, sortBy, columns) : sortable;
  return [...sortedPortion, ...fixed];
}

/** The rows of the current page: everything while grouping or in manual mode. */
export function getPageRows<T>(
  fullRows: T[],
  data: T[],
  { manualPagination, groupBy, page, pageSize }: { manualPagination: boolean; groupBy?: string | null; page?: number; pageSize?: number }
): T[] {
  if (manualPagination) return data;
  // Grouping renders every group (pagination is bypassed), so show all rows.
  if (groupBy) return fullRows;
  if (page !== undefined && pageSize !== undefined) {
    const startIndex = (page - 1) * pageSize;
    return fullRows.slice(startIndex, startIndex + pageSize);
  }
  return fullRows;
}

/**
 * The CSV export of the current view: filtered + sorted rows of every page
 * (the given rows in manual mode) with the visible columns.
 */
export function buildExport<T>(
  input: Omit<RowPipelineInput<T>, 'columns'> & { columns: DataTableColumn<T>[]; visibleColumns: DataTableColumn<T>[] }
): { csv: string; rows: T[] } {
  const { data, columns, visibleColumns, activeFilters, searchValue, sortBy, rowFeatureToggle, manualPagination } = input;
  const rows = manualPagination
    ? data
    : sortData(filterData(data, activeFilters, columns, searchValue, rowFeatureToggle), sortBy, columns);
  return { csv: buildCsv(rows, visibleColumns), rows };
}

/** Hidden keys that name a real column, never hiding every column at once. */
export function validHidden<T>(hidden: string[], columns: DataTableColumn<T>[]): string[] {
  const keys = new Set(columns.map((column) => column.key));
  const next = hidden.filter((key) => keys.has(key));
  return columns.length > 0 && next.length === columns.length ? next.filter((key) => key !== columns[0].key) : next;
}

/**
 * Columns in display order: the keys of `order` first, then any column it does
 * not list (e.g. newly added ones) so nothing silently disappears.
 */
export function orderColumns<T>(columns: DataTableColumn<T>[], order: string[] | null | undefined): DataTableColumn<T>[] {
  if (!order || order.length === 0) return columns;
  const byKey = new Map(columns.map((c) => [c.key, c]));
  const listed = new Set(order);
  const ordered = order.map((k) => byKey.get(k)).filter((c): c is DataTableColumn<T> => c !== undefined);
  const missing = columns.filter((c) => !listed.has(c.key));
  return [...ordered, ...missing];
}

/** The filter list after setting `columnKey`'s filter; an empty value removes it. */
export function applyColumnFilter(
  filters: DataTableFilter[],
  columnKey: string,
  value: DataTableFilter['value'],
  operator?: DataTableFilter['operator']
): DataTableFilter[] {
  const next = filters.filter((f) => f.column !== columnKey);
  if (value !== '' && value !== null && value !== undefined) next.push({ column: columnKey, value, operator: operator || 'contains' });
  return next;
}
