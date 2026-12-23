import { createDataTableStore, dataTableStateEqual } from '../store';
import type { DataTableColumn } from '../types';

interface Person {
  id: string;
  name: string;
  role: string;
  age: number;
}

const people: Person[] = [
  { id: 'ada', name: 'Ada', role: 'Engineer', age: 36 },
  { id: 'grace', name: 'Grace', role: 'Admiral', age: 85 },
  { id: 'linus', name: 'Linus', role: 'Engineer', age: 54 },
  { id: 'margaret', name: 'Margaret', role: 'Engineer', age: 88 },
  { id: 'alan', name: 'Alan', role: 'Mathematician', age: 41 },
];

const columns: DataTableColumn<Person>[] = [
  { key: 'name', header: 'Name', accessor: 'name', sortable: true },
  { key: 'role', header: 'Role', accessor: 'role' },
  { key: 'age', header: 'Age', accessor: 'age', dataType: 'number' },
];

const make = (options: Parameters<typeof createDataTableStore<Person>>[0] = {}) =>
  createDataTableStore<Person>({ data: people, columns, getRowId: (row) => row.id, ...options });

const names = (rows: Person[]) => rows.map((row) => row.name);

describe('createDataTableStore', () => {
  it('starts empty, or from initialState', () => {
    expect(make().getState()).toMatchObject({ sorting: [], columnFilters: [], globalFilter: '', pagination: null, rowSelection: [] });
    const store = make({ initialState: { globalFilter: 'a', hiddenColumns: ['age'] } });
    expect(store.getGlobalFilter()).toBe('a');
    expect(store.getHiddenColumns()).toEqual(['age']);
  });

  it('notifies subscribers once per real change and not for no-ops', () => {
    const onStateChange = jest.fn();
    const store = make({ onStateChange });
    const listener = jest.fn();
    const unsubscribe = store.subscribe(listener);

    store.setGlobalFilter('ada');
    expect(listener).toHaveBeenCalledTimes(1);
    expect(onStateChange).toHaveBeenLastCalledWith(expect.objectContaining({ globalFilter: 'ada' }));

    // Same value, and an equal-by-content array: nothing to report.
    store.setGlobalFilter('ada');
    store.setSorting([]);
    store.setRowSelection([]);
    expect(listener).toHaveBeenCalledTimes(1);

    unsubscribe();
    store.setGlobalFilter('');
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('keeps the identity of slices that did not change', () => {
    const store = make();
    const before = store.getState();
    store.setGlobalFilter('x');
    const after = store.getState();
    expect(after).not.toBe(before);
    expect(after.sorting).toBe(before.sorting);
    expect(after.rowSelection).toBe(before.rowSelection);
  });

  it('sorts: set, toggle through asc → desc → none, reset', () => {
    const store = make();
    store.toggleSorting('name');
    expect(store.getSorting()).toEqual([{ column: 'name', direction: 'asc' }]);
    expect(names(store.getFilteredRows())).toEqual(['Ada', 'Alan', 'Grace', 'Linus', 'Margaret']);
    store.toggleSorting('name');
    expect(names(store.getFilteredRows())[0]).toBe('Margaret');
    store.toggleSorting('name');
    expect(store.getSorting()).toEqual([]);
    store.setSorting([{ column: 'age', direction: 'desc' }]);
    expect(names(store.getFilteredRows())[0]).toBe('Margaret');
    store.resetSorting();
    expect(names(store.getFilteredRows())).toEqual(names(people));
  });

  it('filters by column: one filter per column, empty value clears', () => {
    const store = make();
    store.setColumnFilter('role', 'Engineer', 'eq');
    expect(store.getColumnFilterValue('role')).toBe('Engineer');
    expect(store.getColumnFilter('role')).toEqual({ column: 'role', value: 'Engineer', operator: 'eq' });
    expect(store.getFilteredRowCount()).toBe(3);

    store.setColumnFilter('name', 'a');
    expect(store.getColumnFilters()).toHaveLength(2);
    expect(store.getColumnFilter('name')?.operator).toBe('contains');
    expect(names(store.getFilteredRows())).toEqual(['Ada', 'Margaret']);

    store.setColumnFilter('role', 'Admiral', 'eq');
    expect(store.getColumnFilters().filter((f) => f.column === 'role')).toHaveLength(1);

    store.setColumnFilter('role', '');
    expect(store.getColumnFilterValue('role')).toBeUndefined();
    store.resetColumnFilters();
    expect(store.getColumnFilters()).toEqual([]);
    expect(store.getFilteredRowCount()).toBe(5);
  });

  it('searches across columns', () => {
    const store = make();
    store.setGlobalFilter('math');
    expect(names(store.getFilteredRows())).toEqual(['Alan']);
    store.resetGlobalFilter();
    expect(store.getFilteredRowCount()).toBe(5);
  });

  it('paginates only once given a page size', () => {
    const store = make();
    expect(store.getPage()).toBe(1);
    expect(store.getPageCount()).toBe(1);
    expect(store.getPageRows()).toHaveLength(5);
    store.setPage(2); // no pagination yet
    expect(store.getPagination()).toBeNull();

    store.setPageSize(2);
    expect(store.getPagination()).toEqual({ page: 1, pageSize: 2 });
    expect(store.getPageCount()).toBe(3);
    expect(names(store.getPageRows())).toEqual(['Ada', 'Grace']);

    store.nextPage();
    store.nextPage();
    store.nextPage(); // stops at the last page
    expect(store.getPage()).toBe(3);
    expect(names(store.getPageRows())).toEqual(['Alan']);
    store.previousPage();
    expect(store.getPage()).toBe(2);
    store.setPage(-4);
    expect(store.getPage()).toBe(1);

    // Changing the size goes back to the first page.
    store.setPage(2);
    store.setPageSize(4);
    expect(store.getPagination()).toEqual({ page: 1, pageSize: 4 });

    // The page count follows the filters.
    store.setColumnFilter('role', 'Admiral', 'eq');
    expect(store.getPageCount()).toBe(1);
  });

  it('selects rows: toggle one, toggle the page, toggle every filtered row, reset', () => {
    const store = make({ initialState: { pagination: { page: 1, pageSize: 2 } } });
    store.toggleRow('ada');
    store.toggleRow('ada', true); // already selected
    expect(store.getSelectedRowIds()).toEqual(['ada']);
    expect(store.isRowSelected('ada')).toBe(true);

    store.toggleAll();
    expect(store.getSelectedRowIds()).toEqual(['ada', 'grace']);
    // All of the page selected → the page is deselected, other pages are kept.
    store.setRowSelection(['ada', 'grace', 'alan']);
    store.toggleAll();
    expect(store.getSelectedRowIds()).toEqual(['alan']);

    store.setColumnFilter('role', 'Engineer', 'eq');
    store.toggleAll('filtered');
    expect(store.getSelectedRowIds()).toEqual(['alan', 'ada', 'linus', 'margaret']);
    // Alan is selected but filtered out.
    expect(names(store.getSelectedRows())).toEqual(['Ada', 'Linus', 'Margaret']);

    store.toggleRow('ada', false);
    expect(store.isRowSelected('ada')).toBe(false);
    store.resetRowSelection();
    expect(store.getSelectedRowIds()).toEqual([]);
  });

  it('leaves rows marked unselectable out of toggleAll', () => {
    const store = make({ rowFeatureToggle: (row) => (row.id === 'grace' ? { selectable: false } : null) });
    store.toggleAll();
    expect(store.getSelectedRowIds()).toEqual(['ada', 'linus', 'margaret', 'alan']);
  });

  it('expands rows, one at a time when the table says so', () => {
    const store = make();
    store.toggleRowExpanded('ada');
    store.toggleRowExpanded('grace');
    expect(store.getExpandedRowIds()).toEqual(['ada', 'grace']);
    store.toggleRowExpanded('ada');
    expect(store.getExpandedRowIds()).toEqual(['grace']);

    store._attach({ allowMultipleExpanded: false });
    store.toggleRowExpanded('linus');
    expect(store.getExpandedRowIds()).toEqual(['linus']);
    store.resetExpandedRows();
    expect(store.getExpandedRowIds()).toEqual([]);
  });

  it('hides, orders, sizes and pins columns', () => {
    const store = make();
    const keys = () => store.getVisibleColumns().map((column) => column.key);

    store.toggleColumnVisibility('role');
    expect(store.isColumnVisible('role')).toBe(false);
    expect(keys()).toEqual(['name', 'age']);
    store.toggleColumnVisibility('role', false); // already hidden
    expect(store.getHiddenColumns()).toEqual(['role']);

    // Unknown keys are dropped, and the last column cannot be hidden.
    store.setHiddenColumns(['name', 'role', 'age', 'nope']);
    expect(keys()).toEqual(['name']);
    expect(store.getHiddenColumns()).toEqual(['role', 'age']);

    store.resetColumnVisibility();
    store.setColumnOrder(['age', 'name']);
    expect(store.getColumns().map((column) => column.key)).toEqual(['age', 'name', 'role']);
    expect(keys()).toEqual(['age', 'name', 'role']);

    store.setColumnSize('name', 240);
    expect(store.getColumnSizing()).toEqual({ name: 240 });
    store.setColumnSize('name', null);
    expect(store.getColumnSizing()).toEqual({});

    store.setColumnPin('name', 'left');
    expect(store.getColumnPinning()).toEqual({ name: 'left' });
    store.setColumnPin('name', null);
    expect(store.getColumnPinning()).toEqual({});

    store.resetColumns();
    expect(store.getState()).toMatchObject({ hiddenColumns: [], columnOrder: null, columnSizing: {}, columnPinning: null });
  });

  it('groups: the store value wins over the table prop, and groups toggle against the default', () => {
    const store = make();
    expect(store.getGrouping()).toBeNull();
    store._attach({ groupBy: 'role' });
    expect(store.getGrouping()).toBe('role');
    store.setGrouping('age');
    expect(store.getGrouping()).toBe('age');

    expect(store.isGroupExpanded('Engineer')).toBe(true);
    store.toggleGroup('Engineer');
    expect(store.isGroupExpanded('Engineer')).toBe(false);
    store._attach({ groupsDefaultExpanded: false });
    expect(store.isGroupExpanded('Engineer')).toBe(true);
    expect(store.isGroupExpanded('Admiral')).toBe(false);
    store.resetGroups();
    expect(store.isGroupExpanded('Engineer')).toBe(false);
    // Grouping shows every row on one page.
    store.setPageSize(2);
    expect(store.getPageRows()).toHaveLength(5);
  });

  it('facets a column: counts over the rows the other filters leave', () => {
    const store = make();
    expect(store.getFacetedUniqueValues('role')).toEqual([
      { value: 'Engineer', count: 3 },
      { value: 'Admiral', count: 1 },
      { value: 'Mathematician', count: 1 },
    ]);
    // The column's own filter does not narrow its own facets…
    store.setColumnFilter('role', 'Admiral', 'eq');
    expect(store.getFacetedUniqueValues('role')).toHaveLength(3);
    // …but the search and other columns' filters do.
    store.setGlobalFilter('a');
    store.setColumnFilter('age', 50, 'gt');
    expect(store.getFacetedUniqueValues('role')).toEqual([
      { value: 'Admiral', count: 1 },
      { value: 'Engineer', count: 1 },
    ]);
    expect(store.getFacetedUniqueValues('missing')).toEqual([]);
    // Memoized while nothing it depends on changes.
    expect(store.getFacetedUniqueValues('role')).toBe(store.getFacetedUniqueValues('role'));
  });

  it('skips empty values when faceting', () => {
    const store = createDataTableStore<{ tag: string | null }>({
      data: [{ tag: 'a' }, { tag: null }, { tag: '' }, { tag: 'a' }],
      columns: [{ key: 'tag', header: 'Tag', accessor: 'tag' }],
    });
    expect(store.getFacetedUniqueValues('tag')).toEqual([{ value: 'a', count: 2 }]);
  });

  it('exports the filtered, sorted view with the visible columns through onExport', () => {
    const onExport = jest.fn();
    const store = make({ onExport, initialState: { pagination: { page: 1, pageSize: 1 } } });
    store.setColumnFilter('role', 'Engineer', 'eq');
    store.setSorting([{ column: 'name', direction: 'desc' }]);
    store.toggleColumnVisibility('role');
    const csv = store.exportCsv();
    expect(csv).toBe(['Name,Age', 'Margaret,88', 'Linus,54', 'Ada,36'].join('\r\n'));
    expect(onExport).toHaveBeenCalledWith(csv, [people[3], people[2], people[0]]);
  });

  it('treats data as the fetched page in manual mode', () => {
    const store = make({ manualPagination: true, rowCount: 42, initialState: { pagination: { page: 2, pageSize: 5 } } });
    store.setGlobalFilter('ada');
    expect(store.getFilteredRows()).toBe(people);
    expect(store.getPageRows()).toBe(people);
    expect(store.getFilteredRowCount()).toBe(42);
    expect(store.getPageCount()).toBe(9);
  });

  it('prefers what a mounted table reports, and tells subscribers when the data changes', () => {
    const store = createDataTableStore<Person>();
    expect(store.getFilteredRowCount()).toBe(0);
    const listener = jest.fn();
    store.subscribe(listener);
    const snapshot = store.getSnapshot();
    const state = store.getState();

    store._attach({ data: people, columns });
    expect(listener).toHaveBeenCalledTimes(1);
    expect(store.getSnapshot()).not.toBe(snapshot);
    expect(store.getState()).toBe(state);
    expect(store.getFilteredRowCount()).toBe(5);
    expect(store.getData()).toBe(people);

    store._attach({ data: people, columns });
    expect(listener).toHaveBeenCalledTimes(1);
    store._attach(null);
    expect(store.getFilteredRowCount()).toBe(0);
  });

  it('reset and setState', () => {
    const store = make({ initialState: { globalFilter: 'start' } });
    store.setState({ globalFilter: 'x', rowSelection: ['ada'] });
    store.setState((state) => ({ rowSelection: [...state.rowSelection, 'grace'] }));
    expect(store.getState()).toMatchObject({ globalFilter: 'x', rowSelection: ['ada', 'grace'] });
    store.reset();
    expect(store.getState()).toMatchObject({ globalFilter: 'start', rowSelection: [] });
  });
});

describe('dataTableStateEqual', () => {
  it('compares arrays and plain objects by content, one record deep', () => {
    expect(dataTableStateEqual([1, 2], [1, 2])).toBe(true);
    expect(dataTableStateEqual([1, 2], [2, 1])).toBe(false);
    expect(dataTableStateEqual([{ column: 'a', value: 1 }], [{ column: 'a', value: 1 }])).toBe(true);
    expect(dataTableStateEqual([{ column: 'a', value: 1 }], [{ column: 'a', value: 2 }])).toBe(false);
    expect(dataTableStateEqual({ a: 1 }, { a: 1 })).toBe(true);
    expect(dataTableStateEqual({ a: 1 }, { a: 1, b: 2 })).toBe(false);
    expect(dataTableStateEqual(null, {})).toBe(false);
    expect(dataTableStateEqual('a', 'a')).toBe(true);
  });
});
