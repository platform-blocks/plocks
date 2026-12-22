import { renderHook } from '@testing-library/react-native';

import { useTableData } from '../hooks/useTableData';

it('keeps every row of a large expanded group in order', () => {
  const data = Array.from({ length: 200_000 }, (_, id) => ({ id, group: 'all' }));
  const { result } = renderHook(() => useTableData({
    data,
    columns: [{ key: 'group', header: 'Group', accessor: 'group' }],
    activeFilters: [],
    searchValue: '',
    sortBy: [],
    manualPagination: false,
    groupBy: 'group',
    groupingActive: true,
    groupsDefaultExpanded: true,
  }));

  expect(result.current.flatRows).toHaveLength(data.length);
  expect(result.current.flatRows[0]).toBe(data[0]);
  expect(result.current.flatRows[data.length - 1]).toBe(data[data.length - 1]);
});
