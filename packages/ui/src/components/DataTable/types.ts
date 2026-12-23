import type React from 'react';
import type { ViewStyle } from 'react-native';

import type { BaseProps } from '../../core/types/base';
import type { TextProps } from '../Text';
import type { PaginationProps } from '../Pagination';
import type { TooltipPropValue } from '../Tooltip';
import type { DataTableStore } from './store';

/**
 * A cell / filter / aggregate value. Row shapes are consumer-defined, so the
 * table cannot know these types; `unknown` would force a cast in every cell
 * renderer (`cell: (value) => value.toFixed(1)`), which is why this one alias
 * stays `any`.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- consumer-defined row values (see above)
export type DataTableValue = any;

// Core type aliases
export type SortDirection = 'asc' | 'desc' | null;
export type FilterType = 'text' | 'number' | 'select' | 'date' | 'boolean';
export type ColumnDataType = 'text' | 'number' | 'date' | 'boolean' | 'currency' | 'percentage';
export type DataTableRowId = string | number;

/** Built-in aggregation, or a custom reducer over the group's rows. */
export type AggregateType<T = unknown> =
  | 'sum'
  | 'avg'
  | 'min'
  | 'max'
  | 'count'
  | ((rows: T[]) => number | string);

export interface DataTableColumn<T = DataTableValue> {
  /** Unique identifier for the column */
  key: string;
  /** Display header for the column */
  header: React.ReactNode;
  /** Accessor function or key path */
  accessor: keyof T | ((row: T) => DataTableValue);
  /** Custom cell renderer */
  cell?: (value: DataTableValue, row: T, index: number) => React.ReactNode;
  /** Whether column is sortable */
  sortable?: boolean;
  /** Optional custom comparison function overriding default sorting */
  compare?: (a: DataTableValue, b: DataTableValue, rowA: T, rowB: T) => number;
  /** Whether column is filterable */
  filterable?: boolean;
  /** Filter type for this column */
  filterType?: FilterType;
  /** Filter options for select filter type */
  filterOptions?: Array<{ label: string; value: DataTableValue }>;
  /** Preferred width */
  width?: number | string;
  /** Minimum width */
  minWidth?: number;
  /** Maximum width */
  maxWidth?: number;
  /** Whether the user can resize this column */
  resizable?: boolean;
  /** Whether cells in this column are editable (when table in edit mode) */
  editable?: boolean;
  /** Validation function returning an error message or null */
  validate?: (value: DataTableValue) => string | null;
  /** Data type for formatting & validation */
  dataType?: ColumnDataType;
  /**
   * Content alignment. `left` / `right` are the leading / trailing edges, so
   * they follow the layout direction in RTL.
   */
  align?: 'left' | 'center' | 'right';
  /**
   * Pin the column during horizontal scroll (web). `left` pins it to the
   * leading edge and `right` to the trailing edge (mirrored in RTL).
   */
  sticky?: 'left' | 'right';
  /**
   * Aggregation for this column, shown in group-header rows (per group) and the
   * footer totals row (grand total). Numeric results are formatted with the
   * column's `dataType`; pass a function for custom aggregates.
   */
  aggregate?: AggregateType<T>;
  /** Custom formatter for this column's aggregate value. */
  aggregateFormat?: (value: number | string) => React.ReactNode;
}

export interface DataTableFilter {
  column: string;
  value: DataTableValue;
  operator: 'eq' | 'ne' | 'lt' | 'lte' | 'gt' | 'gte' | 'contains' | 'startsWith' | 'endsWith';
}

export interface DataTableSort {
  column: string;
  direction: SortDirection;
}

export interface DataTablePagination {
  page: number;
  pageSize: number;
  total: number;
}

/** Per-row feature overrides returned by `rowFeatureToggle`. */
export interface DataTableRowFeatures {
  selectable?: boolean;
  editable?: boolean;
  sortable?: boolean;
  filterable?: boolean;
  searchable?: boolean;
}

export interface DataTableBulkAction<T = DataTableValue> {
  /** Unique key */
  key: string;
  /** Button label */
  label: string;
  /** Optional icon */
  icon?: React.ReactNode;
  /** Action invoked with selected row ids & full data */
  action: (selectedRows: DataTableRowId[], data: T[]) => void;
}

export interface DataTableRowAction<T = DataTableValue> {
  /** Unique action key */
  key: string;
  /** Icon to display (icon-only buttons recommended) */
  icon?: React.ReactNode;
  /** Accessible name for the icon button (falls back to the tooltip text, then the key) */
  label?: string;
  /** Action handler */
  onPress?: (row: T, index: number) => void;
  /** Disable this action */
  disabled?: boolean;
  /** Whether to hide this action */
  hidden?: boolean;
  /** Tooltip shown on hover/long-press: text, or a full Tooltip config. */
  tooltip?: TooltipPropValue;
}

export interface DataTableGroupHeaderInfo<T = DataTableValue> {
  value: DataTableValue;
  rows: T[];
  count: number;
  expanded: boolean;
  toggle: () => void;
}

export interface DataTableProps<T = DataTableValue> extends BaseProps<ViewStyle> {
  /**
   * A store from `useDataTable`. The table then reads and writes its sorting,
   * filters, search, pagination, selection, expanded rows, column visibility /
   * order / widths / pins and grouping through it, so controls anywhere in the
   * app can inspect and drive the table. It takes the place of the matching
   * controlled props (`sortBy`, `filters`, `searchValue`, `selectedRows`,
   * `expandedRows`, `columnOrder`, and `pagination` once the store has a page
   * size); their change callbacks still fire. `initialHiddenColumns`,
   * `initialExpandedRows` and the `id` persistence do not apply to store-held
   * state: seed it with the store's `initialState` instead.
   */
  store?: DataTableStore<T>;
  /**
   * Render the built-in toolbar (search, filters, columns, export, bulk
   * actions). Turn it off when the controls live elsewhere.
   * @default true
   */
  withToolbar?: boolean;
  /** Stable id for user preference persistence */
  id?: string;
  /** Data rows */
  data: T[];
  /** Column definitions */
  columns: DataTableColumn<T>[];
  /** Loading state */
  loading?: boolean;
  /** Error message (when defined overrides table body) */
  error?: string | null;
  /** Message to display when there is no data */
  emptyMessage?: string;
  /** Enable global search input */
  searchable?: boolean;
  /** Placeholder text for global search */
  searchPlaceholder?: string;
  /** Controlled global search value */
  searchValue?: string;
  /** Global search change handler */
  onSearchChange?: (value: string) => void;
  /** Current sorting state */
  sortBy?: DataTableSort[];
  /** Sorting change callback */
  onSortChange?: (sort: DataTableSort[]) => void;
  /** Active column filters */
  filters?: DataTableFilter[];
  /** Filter change callback */
  onFilterChange?: (filters: DataTableFilter[]) => void;
  /**
   * Render an always-visible filter row directly beneath the column headers.
   * Each `filterable` column gets an inline control — a text input for
   * text/number/date columns and a dropdown for `select`/`boolean` columns
   * (options auto-derived from the data when `filterOptions` is omitted). This
   * is separate from the per-header filter popover and can be used alongside it.
   */
  showColumnFilters?: boolean;
  /** Pagination state */
  pagination?: DataTablePagination;
  /** Pagination change handler */
  onPaginationChange?: (pagination: DataTablePagination) => void;
  /**
   * Server-side (manual) pagination for API-backed tables. When true the
   * `data` prop is treated as the already-fetched current page: the table
   * performs no client-side slicing, filtering, sorting, or search, and uses
   * `pagination.total` as the authoritative row count for the page count and
   * "X-Y of N" summary. The sort / filter / search controls still fire their
   * respective callbacks so you can refetch — use them in controlled mode
   * (`sortBy`+`onSortChange`, `filters`+`onFilterChange`, `searchValue`+
   * `onSearchChange`). Requires `pagination.total` to be set.
   */
  manualPagination?: boolean;
  /**
   * Props forwarded to the underlying `Pagination` component in the footer
   * (e.g. `siblings`, `boundaries`, `variant`, `size`, `color`, `showFirst`,
   * `showPrevNext`, `labels`). Values here override the DataTable defaults, so
   * you can also disable the built-in total (`showTotal={false}`) or size
   * changer (`showSizeChanger={false}`).
   */
  paginationProps?: Omit<PaginationProps, 'value' | 'defaultValue' | 'current' | 'total' | 'onChange'>;
  /** Enable row selection */
  selectable?: boolean;
  /** Show the per-column options menu in each header. */
  showColumnMenu?: boolean;
  /**
   * Selected row identifiers (controlled). Leave undefined to let the table
   * manage selection itself; `onSelectionChange` fires in both modes.
   */
  selectedRows?: DataTableRowId[];
  /** Selection change handler */
  onSelectionChange?: (selected: DataTableRowId[]) => void;
  /** Stable row ID; required for selection, expansion, and edit mode. */
  getRowId?: (row: T, index: number) => DataTableRowId;
  /**
   * Row activation handler: fires when a body cell is pressed / clicked, or
   * activated with Enter / Space from the keyboard (web). In edit mode an
   * editable cell starts editing instead.
   */
  onRowClick?: (row: T, index: number) => void;
  /** Whether table is in edit mode */
  editMode?: boolean;
  /** Edit mode toggle callback */
  onEditModeChange?: (editMode: boolean) => void;
  /** Commit cell edit. The index is the current visible index; rowId and row identify the record. */
  onCellEdit?: (rowIndex: number, columnKey: string, newValue: DataTableValue, rowId: DataTableRowId, row: T) => void;
  /** Bulk action definitions */
  bulkActions?: DataTableBulkAction<T>[];
  /** Visual table variant */
  variant?: 'default' | 'striped' | 'bordered';
  /** Row density */
  density?: 'compact' | 'normal' | 'comfortable';
  /**
   * Height of the table frame in px; the body scrolls inside it. The toolbar
   * and pagination sit outside it, so it does not size the root.
   */
  h?: number;
  /**
   * Enable FlashList-powered virtualization for large datasets. The list is
   * bounded by `h` (420 by default), so only the visible rows mount.
   */
  virtual?: boolean;
  /** Enable interactive column resizing */
  enableColumnResizing?: boolean;
  /** Per-row feature overrides */
  rowFeatureToggle?: (row: T, index: number) => DataTableRowFeatures | null | undefined;
  /** Initially hidden column keys */
  initialHiddenColumns?: string[];
  /** Called with the hidden column keys whenever the set changes (not on mount). */
  onColumnVisibilityChange?: (hidden: string[]) => void;
  /** Show built-in column visibility manager button */
  showColumnVisibilityManager?: boolean;
  /** Pagination size choices */
  rowsPerPageOptions?: number[];
  /** Show rows-per-page selector */
  showRowsPerPageControl?: boolean;
  /** Per-row action icon buttons (renders trailing actions column when provided) */
  rowActions?: (row: T, index: number) => DataTableRowAction<T>[];
  /** Width of the actions column */
  actionsColumnWidth?: number;
  /** Force striped row backgrounds regardless of variant */
  striped?: boolean;

  // Enhanced styling options
  /** Header row background. Defaults to `theme.backgrounds.subtle`. */
  headerBackgroundColor?: string;
  /**
   * Show skeleton rows while `loading` (default). `false` shows a single
   * "Loading…" row instead.
   */
  enhancedLoading?: boolean;
  /**
   * Show the illustrated empty state (icon, title and `emptyMessage`) —
   * default. `false` shows `emptyMessage` as a plain row.
   */
  enhancedEmptyState?: boolean;
  /** Row hover fill. Defaults to `theme.backgrounds.hover`. */
  hoverColor?: string;
  /**
   * Draw an accent bar on the leading edge of selected rows (default). `false`
   * marks selection with the row fill only.
   */
  enhancedSelection?: boolean;
  /**
   * Horizontal hairlines between rows. Defaults to on for `variant="bordered"`
   * and off otherwise; set explicitly to override either way. `rowBorderWidth`
   * takes precedence when provided.
   */
  showRowDividers?: boolean;
  /**
   * Default color for the outer border, row dividers and column dividers
   * (each can still be overridden by its own `*BorderColor` prop).
   */
  borderColor?: string;
  /** Enable simple row background hover highlight */
  hoverHighlight?: boolean;
  /** Make table take full width of container */
  fullWidth?: boolean;

  // Border styling options
  /** Row border width. Overrides `showRowDividers` / the variant default, including at 0. */
  rowBorderWidth?: number;
  /** Custom row border color */
  rowBorderColor?: string;
  /** Row border style */
  rowBorderStyle?: 'solid' | 'dashed' | 'dotted';
  /**
   * Vertical rules between columns, off unless set — `variant="bordered"` only
   * draws row dividers and the outer border. The rule spans the header, filter
   * row, body, and group/footer rows.
   */
  columnBorderWidth?: number;
  /** Custom column border color */
  columnBorderColor?: string;
  /** Column border style */
  columnBorderStyle?: 'solid' | 'dashed' | 'dotted';
  /** Whether to show outer border around entire table. Defaults to `true`. */
  showOuterBorder?: boolean;
  /** Outer border width */
  outerBorderWidth?: number;
  /** Outer border color */
  outerBorderColor?: string;

  // Expandable rows
  /** Function to render expanded row content */
  expandableRowRender?: (row: T, index: number) => React.ReactNode;
  /** Initially expanded row identifiers */
  initialExpandedRows?: DataTableRowId[];
  /** Controlled expanded rows */
  expandedRows?: DataTableRowId[];
  /** Expanded rows change handler */
  onExpandedRowsChange?: (expanded: DataTableRowId[]) => void;
  /** Allow multiple rows to be expanded at once */
  allowMultipleExpanded?: boolean;
  /** Custom expand/collapse icons */
  expandIcon?: React.ReactNode;
  collapseIcon?: React.ReactNode;

  /** Override props applied to every column header `<Text>` (style, weight, ff, size, color). */
  headerTextProps?: Omit<TextProps, 'children'>;
  /** Override props applied to default-rendered cell text (cells without a custom `cell` renderer). */
  cellTextProps?: Omit<TextProps, 'children'>;

  /**
   * Accessible name for the table, exposed as `aria-label` (screen readers
   * announce it when entering the table). No name is set when omitted.
   */
  ariaLabel?: string;

  /** Show a CSV export button in the toolbar. Exports the current view
   *  (filtered + sorted, all pages) using the visible columns. */
  exportable?: boolean;
  /** File name for the downloaded CSV (default: "data.csv"). */
  exportFileName?: string;
  /**
   * Called with the generated CSV string and the exported rows. When provided
   * it replaces the built-in web download (use it to handle export on native
   * or to post the data elsewhere).
   */
  onExport?: (csv: string, rows: T[]) => void;

  /** Enable drag-to-reorder of column headers (web). */
  enableColumnReordering?: boolean;
  /** Controlled column order (array of column keys). */
  columnOrder?: string[];
  /** Called with the new key order after a drag-reorder. */
  onColumnOrderChange?: (order: string[]) => void;

  // --- Row grouping & aggregation ---
  /**
   * Group rows by this column key. Renders a collapsible group-header row before
   * each group (showing the value, count, and per-column aggregates). Grouping
   * spans all filtered rows, so client pagination is bypassed while active, and
   * it is not applied in `virtual` mode.
   */
  groupBy?: string;
  /** Whether groups start expanded (default: true). */
  groupsDefaultExpanded?: boolean;
  /** Custom renderer for the group-header label cell. */
  renderGroupHeader?: (info: DataTableGroupHeaderInfo<T>) => React.ReactNode;
  /** Render a footer row with grand-total aggregates for aggregate columns. */
  showFooterTotals?: boolean;
  /** Label shown in the first cell of the footer totals row (default: "Total"). */
  footerLabel?: string;
}
