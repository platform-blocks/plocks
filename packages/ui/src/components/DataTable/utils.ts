import type React from 'react';

import type {
  AggregateType,
  ColumnDataType,
  DataTableColumn,
  DataTableFilter,
  DataTableProps,
  DataTableRowFeatures,
  DataTableSort,
  DataTableValue,
  FilterType,
} from './types';

/**
 * Pure data helpers for DataTable: value access, formatting, aggregation,
 * sorting and filtering. Nothing here touches React or the theme, so it can be
 * unit-tested and reused by the sub-components without dragging the table in.
 */

export const getValue = <T,>(row: T, accessor: keyof T | ((row: T) => DataTableValue)): DataTableValue => {
  if (typeof accessor === 'function') {
    return accessor(row);
  }
  return row[accessor];
};

export const formatValue = (value: DataTableValue, dataType: ColumnDataType = 'text'): string => {
  if (value === null || value === undefined) return '';
  
  switch (dataType) {
    case 'number':
      return typeof value === 'number' ? value.toLocaleString() : String(value);
    case 'currency':
      return typeof value === 'number' ? `$${value.toLocaleString()}` : String(value);
    case 'percentage':
      return typeof value === 'number' ? `${(value * 100).toFixed(1)}%` : String(value);
    case 'date':
      return value instanceof Date ? value.toLocaleDateString() : String(value);
    case 'boolean':
      return value ? 'Yes' : 'No';
    default:
      return String(value);
  }
};

export const isNumericType = (dataType?: ColumnDataType): boolean =>
  dataType === 'number' || dataType === 'currency' || dataType === 'percentage';

// Reduce a column's values over a set of rows per its aggregate spec. Numeric
// aggregates coerce values to numbers and ignore null/undefined; `count` is the
// row count; a function receives the rows directly.
export const computeAggregate = <T,>(
  agg: AggregateType<T>,
  rows: T[],
  column: DataTableColumn<T>
): number | string => {
  if (typeof agg === 'function') return agg(rows);
  if (agg === 'count') return rows.length;
  let result = agg === 'min' ? Infinity : agg === 'max' ? -Infinity : 0;
  let count = 0;
  for (const row of rows) {
    const raw = getValue(row, column.accessor);
    if (raw == null || raw === '') continue;
    const value = Number(raw);
    if (Number.isNaN(value)) continue;
    count++;
    if (agg === 'min') result = Math.min(result, value);
    else if (agg === 'max') result = Math.max(result, value);
    else result += value;
  }
  if (count === 0) return agg === 'sum' ? 0 : '';
  return agg === 'avg' ? result / count : result;
};

// Fallback width used when a column has no explicit numeric width — also the
// basis for computing sticky (pinned) column offsets.
export const DEFAULT_COLUMN_WIDTH = 120;
// Fixed leading/trailing helper-column widths (selection / expand / actions).
export const SELECT_COL_WIDTH = 50;
export const EXPAND_COL_WIDTH = 50;

export const getColumnAlign = <T,>(column: DataTableColumn<T>): 'left' | 'center' | 'right' =>
  column.align ?? (isNumericType(column.dataType) ? 'right' : 'left');

// Resolve the filter UI/operator set for a column. Falls back from an explicit
// `filterType`, to a `select` when discrete options exist, to the column's
// `dataType`, and finally to free-text `contains`.
export const getColumnFilterType = <T,>(column: DataTableColumn<T>): FilterType => {
  if (column.filterType) return column.filterType;
  if (column.filterOptions) return 'select';
  switch (column.dataType) {
    case 'number':
    case 'currency':
    case 'percentage':
      return 'number';
    case 'date':
      return 'date';
    case 'boolean':
      return 'boolean';
    default:
      return 'text';
  }
};

export const sortData = <T,>(data: T[], sortBy: DataTableSort[], columns: DataTableColumn<T>[]): T[] => {
  if (!sortBy.length) return data;

  const criteria = sortBy.flatMap(({ column: key, direction }) => {
    const column = columns.find(col => col.key === key);
    return column && direction ? [{ column, direction }] : [];
  });
  return [...data].sort((a, b) => {
    for (const { column, direction } of criteria) {

      const aValue = getValue(a, column.accessor);
      const bValue = getValue(b, column.accessor);

      let comparison = 0;
      
      if (aValue === null || aValue === undefined) comparison = 1;
      else if (bValue === null || bValue === undefined) comparison = -1;
      else if (column.compare) {
        try { comparison = column.compare(aValue, bValue, a, b); } catch { comparison = 0; }
      } else if (typeof aValue === 'string' && typeof bValue === 'string') comparison = aValue.localeCompare(bValue);
      else if (typeof aValue === 'number' && typeof bValue === 'number') comparison = aValue - bValue;
      else if (aValue instanceof Date && bValue instanceof Date) comparison = aValue.getTime() - bValue.getTime();
      else comparison = String(aValue).localeCompare(String(bValue));

      if (comparison !== 0) {
        return direction === 'desc' ? -comparison : comparison;
      }
    }
    return 0;
  });
};

// Normalize a value (Date, timestamp, ISO or `YYYY-MM-DD` string) to a
// timezone-safe, comparable day key (e.g. 2024-01-15 -> 20240115). Returns
// null when the value cannot be parsed as a date. Plain date-only strings are
// parsed literally to avoid the UTC-midnight shift `new Date('YYYY-MM-DD')`
// introduces in negative-offset timezones.
export const toDayKey = (value: unknown): number | null => {
  const fromDate = (d: Date) =>
    isNaN(d.getTime())
      ? null
      : d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate();

  if (value instanceof Date) return fromDate(value);
  if (typeof value === 'number') return fromDate(new Date(value));
  if (typeof value === 'string') {
    const m = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (m) return Number(m[1]) * 10000 + Number(m[2]) * 100 + Number(m[3]);
    return fromDate(new Date(value));
  }
  return null;
};

export const filterData = <T,>(
  data: T[],
  filters: DataTableFilter[],
  columns: DataTableColumn<T>[],
  searchValue?: string,
  rowFeatureToggle?: DataTableProps<T>['rowFeatureToggle']
): T[] => {
  let filteredData = data;

  // Apply column filters
  if (filters.length > 0) {
    filteredData = filteredData.filter((row, idx) => {
      const rowFeatures: DataTableRowFeatures = rowFeatureToggle?.(row, idx) || {};
      // If row is marked non-filterable, always keep it
      if (rowFeatures.filterable === false) return true;
      return filters.every(filter => {
        const column = columns.find(col => col.key === filter.column);
        if (!column) return true;

        const value = getValue(row, column.accessor);
        const filterValue = filter.value;
        const op = filter.operator;

        // Date-aware equality/ordering: compare by calendar day so a
        // `YYYY-MM-DD` filter value matches Date/ISO row values correctly.
        const isDateColumn =
          column.dataType === 'date' || column.filterType === 'date' || value instanceof Date;
        if (
          isDateColumn &&
          (op === 'eq' || op === 'ne' || op === 'lt' || op === 'lte' || op === 'gt' || op === 'gte')
        ) {
          const rowKey = toDayKey(value);
          const filterKey = toDayKey(filterValue);
          if (filterKey === null) return true; // unparseable filter → no-op
          if (rowKey === null) return op === 'ne'; // undated row only matches "not equals"
          switch (op) {
            case 'eq':
              return rowKey === filterKey;
            case 'ne':
              return rowKey !== filterKey;
            case 'lt':
              return rowKey < filterKey;
            case 'lte':
              return rowKey <= filterKey;
            case 'gt':
              return rowKey > filterKey;
            case 'gte':
              return rowKey >= filterKey;
          }
        }

        switch (op) {
          case 'eq':
            return value === filterValue;
          case 'ne':
            return value !== filterValue;
          case 'lt':
            return value < filterValue;
          case 'lte':
            return value <= filterValue;
          case 'gt':
            return value > filterValue;
          case 'gte':
            return value >= filterValue;
          case 'contains':
            return String(value).toLowerCase().includes(String(filterValue).toLowerCase());
          case 'startsWith':
            return String(value).toLowerCase().startsWith(String(filterValue).toLowerCase());
          case 'endsWith':
            return String(value).toLowerCase().endsWith(String(filterValue).toLowerCase());
          default:
            return true;
        }
      });
    });
  }

  // Apply global search
  if (searchValue && searchValue.trim()) {
    const searchTerm = searchValue.toLowerCase().trim();
    filteredData = filteredData.filter((row, idx) => {
      const rowFeatures: DataTableRowFeatures = rowFeatureToggle?.(row, idx) || {};
      if (rowFeatures.searchable === false) return true; // keep regardless of search
      return columns.some(column => {
        const value = getValue(row, column.accessor);
        return String(value).toLowerCase().includes(searchTerm);
      });
    });
  }

  return filteredData;
};

/**
 * Format an aggregate for a column: honor a per-column formatter, else use the
 * column's dataType (rounding averages to 2 dp), else the raw value.
 */
export const formatAggregate = <T,>(column: DataTableColumn<T>, value: number | string): React.ReactNode => {
  if (value === '' || value === null || value === undefined) return null;
  if (column.aggregateFormat) return column.aggregateFormat(value);
  if (typeof value === 'number' && column.aggregate === 'count') return String(value);
  if (typeof value === 'number') {
    const rounded = column.aggregate === 'avg' ? Math.round(value * 100) / 100 : value;
    return formatValue(rounded, column.dataType);
  }
  return String(value);
};

/** RFC-4180 field escaping: quote when the value holds a comma, quote or newline. */
const escapeCsvField = (value: unknown): string => {
  const text = value == null ? '' : String(value);
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

/**
 * Build a CSV document (CRLF line endings) for `rows` using `columns`: a header
 * line from each column's string header (or key), then one formatted line per row.
 */
export const buildCsv = <T,>(rows: T[], columns: DataTableColumn<T>[]): string => {
  const headerLine = columns.map((c) => escapeCsvField(typeof c.header === 'string' ? c.header : c.key)).join(',');
  const bodyLines = rows.map((row) =>
    columns.map((c) => escapeCsvField(formatValue(getValue(row, c.accessor), c.dataType))).join(',')
  );
  return [headerLine, ...bodyLines].join('\r\n');
};

/**
 * The sort state after activating `columnKey`'s header: none → asc → desc →
 * none. The column moves to the front (primary sort); other sorts are kept.
 */
export const nextSort = (sortBy: DataTableSort[], columnKey: string): DataTableSort[] => {
  const current = sortBy.find((s) => s.column === columnKey)?.direction;
  const direction = current === 'asc' ? 'desc' : current === 'desc' ? null : 'asc';
  const rest = sortBy.filter((s) => s.column !== columnKey);
  return direction ? [{ column: columnKey, direction }, ...rest] : rest;
};
