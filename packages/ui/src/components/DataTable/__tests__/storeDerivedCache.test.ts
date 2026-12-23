import * as pipeline from '../pipeline';
import { createDataTableStore } from '../store';
import type { DataTableColumn } from '../types';

jest.mock('../pipeline', () => {
  const actual = jest.requireActual('../pipeline');
  return { ...actual, getFullRows: jest.fn(actual.getFullRows) };
});

const getFullRows = pipeline.getFullRows as jest.MockedFunction<typeof pipeline.getFullRows>;

interface Person {
  id: string;
  name: string;
  role: string;
}

const people: Person[] = [
  { id: 'ada', name: 'Ada', role: 'Engineer' },
  { id: 'grace', name: 'Grace', role: 'Admiral' },
  { id: 'linus', name: 'Linus', role: 'Maintainer' },
  { id: 'margaret', name: 'Margaret', role: 'Engineer' },
];

const columns: DataTableColumn<Person>[] = [
  { key: 'name', header: 'Name', accessor: 'name' },
  { key: 'role', header: 'Role', accessor: 'role' },
];

const createStore = () => createDataTableStore<Person>({ data: people, columns, getRowId: (row) => row.id });

describe('DataTable store derived caches', () => {
  beforeEach(() => getFullRows.mockClear());

  it('keeps the derived rows until one of their inputs changes', () => {
    const store = createStore();
    const filtered = store.getFilteredRows();
    const facets = store.getFacetedUniqueValues('role');

    // Slices the rows do not depend on leave every derived value in place.
    store.toggleRow('ada');
    store.setColumnSize('name', 200);
    store.toggleRowExpanded('grace');
    store.toggleColumnVisibility('role');
    expect(store.getFilteredRows()).toBe(filtered);
    expect(store.getFacetedUniqueValues('role')).toBe(facets);
    expect(getFullRows).toHaveBeenCalledTimes(1);

    store.setGlobalFilter('engineer');
    expect(store.getFilteredRows()).not.toBe(filtered);
    expect(store.getFilteredRows().map((row) => row.id)).toEqual(['ada', 'margaret']);
    expect(store.getFacetedUniqueValues('role')).toEqual([{ value: 'Engineer', count: 2 }]);
    expect(getFullRows).toHaveBeenCalledTimes(2);
  });

  it('keeps the selected rows until the selection or the rows change', () => {
    const store = createStore();
    store.setRowSelection(['ada', 'linus']);
    const selected = store.getSelectedRows();
    expect(selected.map((row) => row.id)).toEqual(['ada', 'linus']);

    store.setColumnSize('name', 200);
    store.setPagination({ page: 1, pageSize: 2 });
    expect(store.getSelectedRows()).toBe(selected);

    store.toggleRow('grace');
    expect(store.getSelectedRows().map((row) => row.id)).toEqual(['ada', 'grace', 'linus']);

    store.setGlobalFilter('engineer');
    expect(store.getSelectedRows().map((row) => row.id)).toEqual(['ada']);
  });

  it('shares its pipeline cache with a table that asks for the same inputs', () => {
    const store = createStore();
    const state = store.getState();
    const input = {
      data: people,
      columns,
      activeFilters: state.columnFilters,
      searchValue: state.globalFilter,
      sortBy: state.sorting,
      rowFeatureToggle: undefined,
      manualPagination: false,
    };
    const rows = store._getFullRows(input);
    expect(store.getFilteredRows()).toBe(rows);
    expect(store._getFullRows({ ...input })).toBe(rows);
    expect(getFullRows).toHaveBeenCalledTimes(1);
  });
});
