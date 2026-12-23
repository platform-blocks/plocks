import { DataTable, Flex, useDataTable } from '@plocks/ui';
import type { DataTableColumn } from '@plocks/ui';

import { people, type Person } from '../data';

const columns: DataTableColumn<Person>[] = [
  { key: 'name', header: 'Name', accessor: 'name', sortable: true },
  { key: 'title', header: 'Title', accessor: 'title', sortable: true, minWidth: 180 },
  { key: 'department', header: 'Department', accessor: 'department', sortable: true },
  { key: 'location', header: 'Location', accessor: 'location' },
];

export function Demo() {
  const table = useDataTable<Person>({ initialState: { pagination: { page: 1, pageSize: 5 } } });

  return (
    <Flex direction="column" gap={12} w="100%">
      <Flex direction="row" gap={8} align="center" wrap="wrap">
        <DataTable.GlobalFilter store={table} />
        <DataTable.ColumnVisibilityToggle store={table} />
        <DataTable.ExportButton store={table} fileName="people.csv" />
      </Flex>
      <DataTable.SelectionBar store={table} />
      <DataTable
        store={table}
        data={people}
        columns={columns}
        getRowId={(row) => row.id}
        selectable
        withToolbar={false}
      />
    </Flex>
  );
}
