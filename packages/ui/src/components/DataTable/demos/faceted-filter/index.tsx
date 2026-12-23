import { Button, DataTable, Flex, useDataTable, useDataTableState } from '@plocks/ui';
import type { DataTableColumn } from '@plocks/ui';

import { people, type Person } from '../data';

const columns: DataTableColumn<Person>[] = [
  { key: 'name', header: 'Name', accessor: 'name', sortable: true },
  { key: 'department', header: 'Department', accessor: 'department', sortable: true },
  { key: 'status', header: 'Status', accessor: 'status', sortable: true },
];

export function Demo() {
  const table = useDataTable<Person>();
  const facets = useDataTableState(table, (_state, store) => store.getFacetedUniqueValues('department'));
  const active = useDataTableState(table, (_state, store) => store.getColumnFilterValue('department'));

  return (
    <Flex direction="column" gap={12} w="100%">
      <Flex direction="row" gap={8} wrap="wrap">
        {facets.map(({ value, count }) => (
          <Button
            key={value}
            size="xs"
            variant={active === value ? 'filled' : 'outline'}
            onPress={() => table.setColumnFilter('department', active === value ? null : value, 'eq')}
          >
            {`${value} (${count})`}
          </Button>
        ))}
      </Flex>
      <DataTable store={table} data={people} columns={columns} getRowId={(row) => row.id} withToolbar={false} />
    </Flex>
  );
}
