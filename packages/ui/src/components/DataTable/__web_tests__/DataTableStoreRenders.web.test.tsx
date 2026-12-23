/**
 * Render-cost tests for a store-driven table.
 *
 * A store change re-renders only what shows it: rows are memoized on their own
 * props, the row pipeline is cached on its inputs (and shared with the store's
 * derived getters), header cells and the built-in toolbar are memoized, and
 * the toolbar blocks subscribe to their own slice. These tests pin that down
 * with counters: cell renderer calls per row, pipeline runs, header-cell
 * renders, aggregate runs and React commits.
 */

import React, { Profiler } from 'react';
import { act, fireEvent, render as rtlRender, screen } from '@testing-library/react';

import { PlocksProvider } from '../../../core/theme/PlocksProvider';
import { DataTable } from '../DataTable';
import * as pipeline from '../pipeline';
import { createDataTableStore, type DataTableStore } from '../store';
import type { DataTableColumn, DataTableProps } from '../types';
import { useDataTableState } from '../useDataTable';

jest.mock('@shopify/flash-list', () => ({ FlashList: () => null }));
jest.mock('../pipeline', () => {
  const actual = jest.requireActual('../pipeline');
  return { ...actual, getFullRows: jest.fn(actual.getFullRows) };
});

// Every header cell renders one column menu (the only `bottom-end` one; the
// pagination footer's opens upwards), so its renders count header-cell renders.
const mockHeaderCells = { renders: 0 };
jest.mock('../../Menu', () => {
  const actual = jest.requireActual('../../Menu');
  const mockReact = jest.requireActual('react');
  return {
    ...actual,
    Menu: (props: Record<string, unknown>) => {
      if (props.position === 'bottom-end') mockHeaderCells.renders += 1;
      return mockReact.createElement(actual.Menu, props);
    },
  };
});

// The built-in toolbar and the GlobalFilter block both render this search field.
const mockSearchFields = { renders: 0 };
jest.mock('../parts/ToolbarControls', () => {
  const actual = jest.requireActual('../parts/ToolbarControls');
  const mockReact = jest.requireActual('react');
  return {
    ...actual,
    ToolbarSearch: (props: Record<string, unknown>) => {
      mockSearchFields.renders += 1;
      return mockReact.createElement(actual.ToolbarSearch, props);
    },
  };
});

const getFullRows = pipeline.getFullRows as jest.MockedFunction<typeof pipeline.getFullRows>;

interface Item {
  id: string;
  name: string;
  team: string;
}

const ROWS = 200;
const items: Item[] = Array.from({ length: ROWS }, (_unused, index) => ({
  id: `row-${index}`,
  name: `Item ${String(index).padStart(3, '0')}`,
  team: index % 2 === 0 ? 'even' : 'odd',
}));

const cellRenders = new Map<string, number>();
const totalCellRenders = () => Array.from(cellRenders.values()).reduce((sum, count) => sum + count, 0);
const rowsRendered = () => Array.from(cellRenders.keys());

let aggregateRuns = 0;

const columns: DataTableColumn<Item>[] = [
  {
    key: 'name',
    header: 'Name',
    accessor: 'name',
    sortable: true,
    width: 160,
    resizable: true,
    cell: (value, row) => {
      cellRenders.set(row.id, (cellRenders.get(row.id) ?? 0) + 1);
      return <span>{String(value)}</span>;
    },
  },
  {
    key: 'team',
    header: 'Team',
    accessor: 'team',
    filterable: true,
    aggregate: (values) => {
      aggregateRuns += 1;
      return values.length;
    },
  },
];

const getRowId = (row: Item) => row.id;

const commits = { search: 0, columns: 0, selection: 0, table: 0, shown: 0 };
const count = (key: keyof typeof commits) => () => {
  commits[key] += 1;
};
const onSearch = count('search');
const onColumns = count('columns');
const onSelection = count('selection');
const onTable = count('table');
const onShown = count('shown');

const resetCounters = () => {
  cellRenders.clear();
  getFullRows.mockClear();
  mockHeaderCells.renders = 0;
  mockSearchFields.renders = 0;
  aggregateRuns = 0;
  (Object.keys(commits) as Array<keyof typeof commits>).forEach((key) => {
    commits[key] = 0;
  });
};

/** A consumer of a derived getter, as an app would write one next to the table. */
function ShownCount({ store }: { store: DataTableStore<Item> }) {
  const shown = useDataTableState(store, (_state, current) => current.getFilteredRowCount());
  return <span data-testid="shown">{shown}</span>;
}

const renderTable = (store: DataTableStore<Item>, props: Partial<DataTableProps<Item>> = {}) => {
  const view = rtlRender(
    <PlocksProvider>
      <Profiler id="search" onRender={onSearch}>
        <DataTable.GlobalFilter store={store} />
      </Profiler>
      <Profiler id="columns" onRender={onColumns}>
        <DataTable.ColumnVisibilityToggle store={store} />
      </Profiler>
      <Profiler id="selection" onRender={onSelection}>
        <DataTable.SelectionBar store={store} />
      </Profiler>
      <Profiler id="shown" onRender={onShown}>
        <ShownCount store={store} />
      </Profiler>
      <Profiler id="table" onRender={onTable}>
        <DataTable
          store={store}
          data={items}
          columns={columns}
          getRowId={getRowId}
          ariaLabel="Items"
          withToolbar={false}
          selectable
          enableColumnResizing
          {...props}
        />
      </Profiler>
    </PlocksProvider>
  );
  resetCounters();
  return view;
};

describe('<DataTable store> render cost', () => {
  it('re-renders one row, and no header cell, when one row is selected', () => {
    const store = createDataTableStore<Item>();
    renderTable(store);
    expect(screen.getAllByRole('checkbox', { name: /^Select row/ })).toHaveLength(ROWS);

    // From outside, through the store.
    act(() => store.toggleRow('row-7'));
    expect(rowsRendered()).toEqual(['row-7']);
    expect(totalCellRenders()).toBe(1);
    expect(mockHeaderCells.renders).toBe(0);
    expect(getFullRows).not.toHaveBeenCalled();
    // The blocks that show the selection follow it; the others stay put.
    expect(commits.selection).toBeGreaterThan(0);
    expect(commits.search + commits.columns + commits.shown).toBe(0);

    // From the row's own checkbox.
    resetCounters();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Select row 12' }));
    expect(store.getSelectedRowIds()).toEqual(['row-7', 'row-11']);
    expect(rowsRendered()).toEqual(['row-11']);
    expect(mockHeaderCells.renders).toBe(0);
    expect(screen.getByRole('checkbox', { name: 'Select all rows' }).getAttribute('aria-checked')).toBe('mixed');

    // Deselecting is as cheap.
    resetCounters();
    act(() => store.toggleRow('row-7', false));
    expect(rowsRendered()).toEqual(['row-7']);
  });

  it('re-renders one row when one row is expanded', () => {
    const store = createDataTableStore<Item>();
    renderTable(store, { expandableRowRender: (row) => <span>{`Detail of ${row.name}`}</span> });

    act(() => store.toggleRowExpanded('row-3'));
    expect(rowsRendered()).toEqual(['row-3']);
    expect(mockHeaderCells.renders).toBe(0);
    expect(getFullRows).not.toHaveBeenCalled();
    expect(commits.search + commits.columns + commits.selection + commits.shown).toBe(0);
  });

  it('runs the pipeline once per search change, shared with the derived getters', () => {
    const store = createDataTableStore<Item>();
    renderTable(store);
    expect(screen.getByTestId('shown').textContent).toBe(String(ROWS));

    // 'Item 01' matches Item 010 … Item 019.
    act(() => store.setGlobalFilter('Item 01'));
    expect(getFullRows).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('shown').textContent).toBe('10');
    expect(screen.getAllByRole('checkbox', { name: /^Select row/ })).toHaveLength(10);
    // Only rows that are shown render: the ten that matched moved up to new positions.
    expect(rowsRendered()).toHaveLength(10);
    expect(totalCellRenders()).toBe(10);
    expect(mockHeaderCells.renders).toBe(0);

    // Narrowing to rows that keep their position renders none of them again.
    resetCounters();
    act(() => store.setGlobalFilter('Item 010'));
    expect(getFullRows).toHaveBeenCalledTimes(1);
    expect(screen.getAllByRole('checkbox', { name: /^Select row/ })).toHaveLength(1);
    expect(totalCellRenders()).toBe(0);

    // Widening renders the 99 rows that come in and the one that moved down, each once.
    resetCounters();
    act(() => store.setGlobalFilter('Item 0'));
    expect(getFullRows).toHaveBeenCalledTimes(1);
    expect(rowsRendered()).toHaveLength(100);
    expect(totalCellRenders()).toBe(100);

    // Typing in the search block goes through the same single run.
    resetCounters();
    fireEvent.change(screen.getByRole('textbox', { name: 'Search' }), { target: { value: 'Item 00' } });
    expect(store.getGlobalFilter()).toBe('Item 00');
    expect(getFullRows).toHaveBeenCalledTimes(1);
    expect(totalCellRenders()).toBe(0);
  });

  it('does not filter or sort again while a column is resized', () => {
    const store = createDataTableStore<Item>({ initialState: { sorting: [{ column: 'name', direction: 'desc' }] } });
    renderTable(store);

    act(() => store.setColumnSize('name', 220));
    act(() => store.setColumnSize('name', 240));
    expect(getFullRows).not.toHaveBeenCalled();
    // The widths are applied by every row, so each renders once per width.
    expect(totalCellRenders()).toBe(ROWS * 2);
    expect(commits.search + commits.columns + commits.selection + commits.shown).toBe(0);
  });

  it('leaves the toolbar blocks alone when another slice changes', () => {
    const store = createDataTableStore<Item>({ initialState: { pagination: { page: 1, pageSize: 50 } } });
    renderTable(store);

    act(() => store.setSorting([{ column: 'name', direction: 'desc' }]));
    act(() => store.setPage(2));
    act(() => store.setColumnSize('name', 200));
    act(() => store.setColumnPin('name', 'left'));
    act(() => store.toggleRowExpanded('row-1'));
    act(() => store.toggleGroup('even'));
    expect(commits.search).toBe(0);
    expect(commits.columns).toBe(0);
    expect(commits.selection).toBe(0);

    // Each block still follows its own slice.
    act(() => store.setGlobalFilter('Item 1'));
    expect(commits.search).toBeGreaterThan(0);
    expect(commits.columns).toBe(0);
    expect(commits.selection).toBe(0);
    act(() => store.toggleRow('row-100'));
    expect(commits.selection).toBeGreaterThan(0);
    expect(commits.columns).toBe(0);
    act(() => store.toggleColumnVisibility('team'));
    expect(commits.columns).toBeGreaterThan(0);
  });

  it('does not re-render the table for a slice it does not show', () => {
    const store = createDataTableStore<Item>();
    renderTable(store);

    // No `expandableRowRender` and no grouping: these slices have nothing to show.
    act(() => store.toggleRowExpanded('row-3'));
    act(() => store.toggleGroup('even'));
    expect(commits.table).toBe(0);
    expect(totalCellRenders()).toBe(0);
    expect(store.getExpandedRowIds()).toEqual(['row-3']);
  });

  it('keeps header cells and the built-in toolbar out of changes they do not show', () => {
    const store = createDataTableStore<Item>({ initialState: { pagination: { page: 1, pageSize: 50 } } });
    renderTable(store, { withToolbar: true });
    const search = screen.getAllByRole('textbox', { name: 'Search' });
    expect(search).toHaveLength(2);

    act(() => store.setPage(2));
    expect(mockHeaderCells.renders).toBe(0);
    expect(mockSearchFields.renders).toBe(0);
    expect(totalCellRenders()).toBe(50);

    // Sorting is shown by the header cells, not by the toolbar.
    resetCounters();
    act(() => store.toggleSorting('name'));
    expect(mockHeaderCells.renders).toBe(columns.length);
    expect(mockSearchFields.renders).toBe(0);

    // The search text is shown by the toolbar (and the block), not by the header.
    resetCounters();
    act(() => store.setGlobalFilter('Item 1'));
    expect(mockSearchFields.renders).toBe(2);
    expect(mockHeaderCells.renders).toBe(0);
  });

  it('aggregates again only when the rows change', () => {
    const store = createDataTableStore<Item>();
    renderTable(store, { showFooterTotals: true });

    act(() => store.toggleRow('row-7'));
    act(() => store.setSorting([{ column: 'team', direction: 'asc' }]));
    act(() => store.setGlobalFilter('Item 01'));
    // Selection leaves the rows alone; sorting and filtering each produce a new row set.
    expect(aggregateRuns).toBe(2);
  });

  it('aggregates one group, not every group, when a row in a group is selected', () => {
    const store = createDataTableStore<Item>({ initialState: { grouping: 'team' } });
    renderTable(store);
    expect(screen.getAllByRole('checkbox', { name: /^Select row/ })).toHaveLength(ROWS);

    act(() => store.toggleRow('row-7'));
    expect(aggregateRuns).toBe(0);
    expect(rowsRendered()).toEqual(['row-7']);

    // Collapsing a group re-renders that group's header; the other group's rows move up.
    resetCounters();
    act(() => store.toggleGroup('even'));
    expect(aggregateRuns).toBe(1);
    expect(screen.getAllByRole('checkbox', { name: /^Select row/ })).toHaveLength(ROWS / 2);
  });
});

describe('<DataTable> without a store', () => {
  it('re-renders one row when one row is selected', () => {
    function Controlled() {
      const [selected, setSelected] = React.useState<Array<string | number>>([]);
      return (
        <DataTable
          data={items}
          columns={columns}
          getRowId={getRowId}
          ariaLabel="Items"
          selectable
          selectedRows={selected}
          onSelectionChange={setSelected}
          showFooterTotals
        />
      );
    }
    rtlRender(
      <PlocksProvider>
        <Controlled />
      </PlocksProvider>
    );
    resetCounters();

    fireEvent.click(screen.getByRole('checkbox', { name: 'Select row 12' }));
    expect(rowsRendered()).toEqual(['row-11']);
    expect(mockHeaderCells.renders).toBe(0);
    expect(getFullRows).not.toHaveBeenCalled();
    expect(aggregateRuns).toBe(0);
  });
});
