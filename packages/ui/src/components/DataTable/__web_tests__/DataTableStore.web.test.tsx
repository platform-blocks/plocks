import React from 'react';
import { act, fireEvent, render as rtlRender, renderHook, screen, within } from '@testing-library/react';

import { PlocksProvider } from '../../../core/theme/PlocksProvider';
import { DataTable } from '../DataTable';
import { createDataTableStore, type DataTableStore } from '../store';
import type { DataTableColumn, DataTableProps } from '../types';
import { useDataTable, useDataTableState } from '../useDataTable';

jest.mock('@shopify/flash-list', () => ({ FlashList: () => null }));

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
  { key: 'name', header: 'Name', accessor: 'name', sortable: true },
  { key: 'role', header: 'Role', accessor: 'role', filterable: true },
];

const getRowId = (row: Person) => row.id;

const render = (ui: React.ReactElement) => rtlRender(<PlocksProvider>{ui}</PlocksProvider>);

const renderTable = (store: DataTableStore<Person>, props: Partial<DataTableProps<Person>> = {}) =>
  render(
    <DataTable
      store={store}
      data={people}
      columns={columns}
      getRowId={getRowId}
      ariaLabel="People"
      withToolbar={false}
      {...props}
    />
  );

/** Names in the first body column, top to bottom. */
const shownNames = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0]?.textContent)
    .filter(Boolean);
const headers = () => screen.getAllByRole('columnheader').map((header) => header.textContent);

describe('<DataTable store>', () => {
  it('renders from the store state and follows changes made from outside', () => {
    const store = createDataTableStore<Person>({ initialState: { sorting: [{ column: 'name', direction: 'desc' }] } });
    renderTable(store);
    expect(shownNames()).toEqual(['Margaret', 'Linus', 'Grace', 'Ada']);

    act(() => store.setGlobalFilter('engineer'));
    expect(shownNames()).toEqual(['Margaret', 'Ada']);

    act(() => {
      store.resetGlobalFilter();
      store.setColumnFilter('role', 'Admiral', 'eq');
    });
    expect(shownNames()).toEqual(['Grace']);

    act(() => {
      store.resetColumnFilters();
      store.resetSorting();
      store.toggleColumnVisibility('role');
    });
    expect(shownNames()).toEqual(['Ada', 'Grace', 'Linus', 'Margaret']);
    expect(headers()).toEqual(['Name']);

    act(() => {
      store.resetColumns();
      store.setColumnOrder(['role', 'name']);
    });
    expect(headers()).toEqual(['Role', 'Name']);
  });

  it('writes header sorting back to the store without any sort props, and still calls onSortChange', () => {
    const store = createDataTableStore<Person>();
    const onSortChange = jest.fn();
    renderTable(store, { onSortChange });
    fireEvent.click(screen.getByRole('button', { name: 'Name' }));
    expect(store.getSorting()).toEqual([{ column: 'name', direction: 'asc' }]);
    expect(onSortChange).toHaveBeenCalledWith([{ column: 'name', direction: 'asc' }]);
    fireEvent.click(screen.getByRole('button', { name: 'Name' }));
    expect(shownNames()).toEqual(['Margaret', 'Linus', 'Grace', 'Ada']);
  });

  it('paginates from the store and clamps the page when filtering shrinks the result', () => {
    const store = createDataTableStore<Person>({ initialState: { pagination: { page: 2, pageSize: 2 } } });
    renderTable(store);
    expect(shownNames()).toEqual(['Linus', 'Margaret']);
    expect(store.getPageCount()).toBe(2);

    act(() => store.setPage(1));
    expect(shownNames()).toEqual(['Ada', 'Grace']);

    act(() => {
      store.setPage(2);
      store.setGlobalFilter('admiral');
    });
    expect(shownNames()).toEqual(['Grace']);
    expect(store.getPage()).toBe(1);
  });

  it('shares selection both ways', () => {
    const store = createDataTableStore<Person>();
    const onSelectionChange = jest.fn();
    renderTable(store, { selectable: true, onSelectionChange });
    const checkboxes = () => screen.getAllByRole('checkbox') as HTMLInputElement[];

    fireEvent.click(checkboxes()[1]);
    expect(store.getSelectedRowIds()).toEqual(['ada']);
    expect(onSelectionChange).toHaveBeenCalledWith(['ada']);

    act(() => store.toggleAll());
    expect(store.getSelectedRowIds()).toEqual(['ada', 'grace', 'linus', 'margaret']);
    expect(checkboxes().every((box) => box.checked || box.getAttribute('aria-checked') === 'true')).toBe(true);

    act(() => store.resetRowSelection());
    expect(checkboxes().some((box) => box.checked || box.getAttribute('aria-checked') === 'true')).toBe(false);
  });

  it('reports its data and columns so the derived getters work without passing them twice', () => {
    const store = createDataTableStore<Person>();
    const { unmount } = renderTable(store);
    expect(store.getFilteredRowCount()).toBe(4);
    expect(store.getVisibleColumns().map((column) => column.key)).toEqual(['name', 'role']);
    expect(store.getFacetedUniqueValues('role')[0]).toEqual({ value: 'Engineer', count: 2 });
    unmount();
    expect(store.getFilteredRowCount()).toBe(0);
  });

  it('groups by the store and keeps collapsed groups there', () => {
    const store = createDataTableStore<Person>({ initialState: { grouping: 'role' } });
    renderTable(store);
    expect(screen.getByText('Engineer (2)')).toBeTruthy();
    expect(screen.queryByText('Ada')).not.toBeNull();
    act(() => store.toggleGroup('Engineer'));
    expect(screen.queryByText('Ada')).toBeNull();
    expect(screen.queryByText('Grace')).not.toBeNull();
  });

  it('leaves a table without a store exactly as it was', () => {
    render(<DataTable data={people} columns={columns} getRowId={getRowId} ariaLabel="People" />);
    expect(shownNames()).toEqual(['Ada', 'Grace', 'Linus', 'Margaret']);
    fireEvent.change(screen.getByRole('textbox', { name: 'Search' }), { target: { value: 'linus' } });
    expect(shownNames()).toEqual(['Linus']);
  });
});

describe('useDataTable / useDataTableState', () => {
  it('returns one store for the life of the component and keeps its options current', () => {
    const { result, rerender } = renderHook(({ data }: { data: Person[] }) => useDataTable<Person>({ data, columns }), {
      initialProps: { data: people },
    });
    const first = result.current;
    expect(first.getFilteredRowCount()).toBe(4);
    rerender({ data: people.slice(0, 1) });
    expect(result.current).toBe(first);
    expect(first.getFilteredRowCount()).toBe(1);
  });

  it('re-renders a subscriber only when its selected value changes', () => {
    const store = createDataTableStore<Person>({ data: people, columns, getRowId });
    let countRenders = 0;
    let shownRenders = 0;
    const Count = () => {
      countRenders += 1;
      return <span data-testid="count">{useDataTableState(store, (state) => state.rowSelection.length)}</span>;
    };
    const Shown = () => {
      shownRenders += 1;
      return <span data-testid="shown">{useDataTableState(store, (_state, s) => s.getFilteredRowCount())}</span>;
    };
    rtlRender(<><Count /><Shown /></>);
    expect(countRenders).toBe(1);

    act(() => store.setGlobalFilter('engineer'));
    expect(screen.getByTestId('shown').textContent).toBe('2');
    expect(countRenders).toBe(1);
    expect(shownRenders).toBe(2);

    act(() => store.toggleRow('ada'));
    expect(screen.getByTestId('count').textContent).toBe('1');
    expect(countRenders).toBe(2);
    expect(shownRenders).toBe(2);

    // Derived values follow the data too.
    act(() => store._setOptions({ data: people.slice(0, 1), columns, getRowId }));
    expect(screen.getByTestId('shown').textContent).toBe('1');
  });
});

describe('DataTable toolbar blocks', () => {
  it('GlobalFilter searches the table from outside it', () => {
    const store = createDataTableStore<Person>();
    render(
      <>
        <DataTable.GlobalFilter store={store} placeholder="Find people" />
        <DataTable store={store} data={people} columns={columns} getRowId={getRowId} withToolbar={false} />
      </>
    );
    const input = screen.getByPlaceholderText('Find people') as HTMLInputElement;
    fireEvent.change(input, { target: { value: 'grace' } });
    expect(store.getGlobalFilter()).toBe('grace');
    expect(shownNames()).toEqual(['Grace']);

    act(() => store.resetGlobalFilter());
    expect(input.value).toBe('');
    expect(shownNames()).toHaveLength(4);
  });

  it('ColumnVisibilityToggle hides and restores columns', async () => {
    // jsdom has no layout; the popover only opens against a measurable anchor.
    const originalRect = Element.prototype.getBoundingClientRect;
    Element.prototype.getBoundingClientRect = () =>
      ({ x: 20, y: 40, top: 40, left: 20, right: 180, bottom: 80, width: 160, height: 40, toJSON: () => ({}) }) as DOMRect;
    const settle = () => act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 150));
    });
    const store = createDataTableStore<Person>();
    render(
      <>
        <DataTable.ColumnVisibilityToggle store={store} />
        <DataTable store={store} data={people} columns={columns} getRowId={getRowId} withToolbar={false} />
      </>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Columns' }));
    await settle();
    fireEvent.click(screen.getByRole('checkbox', { name: 'Role' }));
    expect(store.getHiddenColumns()).toEqual(['role']);
    expect(headers()).toEqual(['Name']);
    // The last visible column cannot be hidden.
    expect(screen.getByRole('checkbox', { name: 'Name' }).getAttribute('aria-disabled')).toBe('true');

    fireEvent.click(screen.getByRole('button', { name: /reset/i }));
    expect(store.getHiddenColumns()).toEqual([]);
    expect(headers()).toEqual(['Name', 'Role']);
    Element.prototype.getBoundingClientRect = originalRect;
  });

  it('ExportButton exports the current view through the table export path', () => {
    const onExport = jest.fn();
    const store = createDataTableStore<Person>({ initialState: { globalFilter: 'engineer', hiddenColumns: ['role'] } });
    render(
      <>
        <DataTable.ExportButton store={store} fileName="people.csv" />
        <DataTable store={store} data={people} columns={columns} getRowId={getRowId} withToolbar={false} onExport={onExport} />
      </>
    );
    fireEvent.click(screen.getByRole('button', { name: /export/i }));
    expect(onExport).toHaveBeenCalledWith(['Name', 'Ada', 'Margaret'].join('\r\n'), [people[0], people[3]]);
  });

  it('ExportButton downloads under its fileName when there is no onExport', () => {
    const createObjectURL = jest.fn(() => 'blob:x');
    const revokeObjectURL = jest.fn();
    Object.assign(URL, { createObjectURL, revokeObjectURL });
    let downloaded: string | undefined;
    const click = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      downloaded = this.download;
    });
    const store = createDataTableStore<Person>({ data: people, columns });
    render(<DataTable.ExportButton store={store} fileName="people.csv" />);
    fireEvent.click(screen.getByRole('button', { name: /export/i }));
    expect(downloaded).toBe('people.csv');
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    click.mockRestore();
  });

  it('SelectionBar shows the count and bulk actions only while rows are selected', () => {
    const archive = jest.fn();
    const store = createDataTableStore<Person>();
    render(
      <>
        <DataTable.SelectionBar
          store={store}
          testID="bar"
          bulkActions={[{ key: 'archive', label: 'Archive', action: archive }]}
        >
          {({ selectedRows }) => <span data-testid="who">{selectedRows.map((row) => row.name).join(',')}</span>}
        </DataTable.SelectionBar>
        <DataTable store={store} data={people} columns={columns} getRowId={getRowId} selectable withToolbar={false} />
      </>
    );
    expect(screen.queryByTestId('bar')).toBeNull();

    act(() => store.setRowSelection(['grace', 'ada']));
    expect(within(screen.getByTestId('bar')).getByText('2 selected')).toBeTruthy();
    expect(screen.getByTestId('who').textContent).toBe('Ada,Grace');

    fireEvent.click(screen.getByRole('button', { name: 'Archive' }));
    expect(archive).toHaveBeenCalledWith(['grace', 'ada'], people);

    fireEvent.click(screen.getByRole('button', { name: 'Clear selection' }));
    expect(store.getSelectedRowIds()).toEqual([]);
    expect(screen.queryByTestId('bar')).toBeNull();
  });
});
