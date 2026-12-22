import { useI18n } from '../../core/i18n/I18nContext';
import React, { useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { useDebouncedCallback } from '../../hooks/useDebouncedCallback/useDebouncedCallback';
import { Input } from '../Input';
import { Select } from '../Select';
import { getValue } from './utils';
import type { DataTableColumn, DataTableFilter, DataTableValue, FilterType } from './types';

interface ColumnFilterInputProps<T> {
  column: DataTableColumn<T>;
  /** Resolved filter UI type for the column. */
  filterType: FilterType;
  /** Currently applied filter for this column, if any. */
  currentFilter?: DataTableFilter;
  /** Full data set, used to auto-derive select options when none are provided. */
  data?: T[];
  /** Commit a value (empty clears the filter). */
  onCommit: (value: DataTableValue, operator: DataTableFilter['operator']) => void;
  align?: 'left' | 'center' | 'right';
}

// Default operator applied by the under-header inline filters. Text uses a
// forgiving substring match; discrete/numeric/date types match exactly.
function defaultOperator(filterType: FilterType): DataTableFilter['operator'] {
  switch (filterType) {
    case 'number':
    case 'date':
    case 'select':
    case 'boolean':
      return 'eq';
    default:
      return 'contains';
  }
}

const TEXT_ALIGN = { left: 'left', center: 'center', right: 'right' } as const;
const NO_ROWS: never[] = [];

/**
 * Compact, single-line filter control rendered beneath a column header when
 * `showColumnFilters` is enabled. Text/number/date columns get a debounced
 * text input; select/boolean columns get a dropdown. It is intentionally
 * leaner than {@link AdvancedFilterControl} (no operator picker or chips) so it
 * fits inside a table row.
 */
export function ColumnFilterInput<T>({
  column,
  filterType,
  currentFilter,
  data = NO_ROWS,
  onCommit,
  align = 'left',
}: ColumnFilterInputProps<T>) {
  const { t: translateBuiltin } = useI18n();
  const operator = defaultOperator(filterType);
  const appliedValue: DataTableValue = currentFilter?.value ?? '';
  const [value, setValue] = useState<DataTableValue>(appliedValue);

  // Keep the local input in sync when the filter is cleared/changed externally
  // (e.g. a "Clear all filters" action or controlled `filters` prop).
  const [syncedValue, setSyncedValue] = useState<DataTableValue>(appliedValue);
  if (appliedValue !== syncedValue) {
    setSyncedValue(appliedValue);
    setValue(appliedValue);
  }

  const debouncedCommit = useDebouncedCallback((next: DataTableValue) => onCommit(next, operator), 300);

  const label = typeof column.header === 'string' ? `Filter ${column.header}` : undefined;

  const selectOptions = useMemo(() => {
    if (filterType !== 'select') return [];
    if (column.filterOptions) return column.filterOptions;
    const seen = new Set<DataTableValue>();
    data.forEach((row) => {
      const v = getValue(row, column.accessor);
      if (v !== null && v !== undefined && v !== '') seen.add(v);
    });
    return Array.from(seen)
      .sort()
      .slice(0, 50)
      .map((v) => ({ label: String(v), value: v }));
  }, [filterType, column.filterOptions, column.accessor, data]);

  if (filterType === 'select') {
    return (
      <Select
        size="xs"
        placeholder={translateBuiltin('plocks.all')}
        accessibilityLabel={label}
        options={[{ label: translateBuiltin('plocks.all'), value: '' }, ...selectOptions]}
        value={value === undefined ? '' : value}
        onChange={(next) => {
          setValue(next);
          onCommit(next === '' ? undefined : next, operator);
        }}
      />
    );
  }

  if (filterType === 'boolean') {
    return (
      <Select
        size="xs"
        placeholder={translateBuiltin('plocks.all')}
        accessibilityLabel={label}
        options={[
          { label: translateBuiltin('plocks.all'), value: '' },
          { label: 'Yes', value: true },
          { label: 'No', value: false },
        ]}
        value={value === '' || value === undefined ? '' : value}
        onChange={(next) => {
          setValue(next);
          onCommit(next === '' ? undefined : next, operator);
        }}
      />
    );
  }

  const placeholder = filterType === 'date' ? 'YYYY-MM-DD' : translateBuiltin('plocks.filter');

  return (
    <View style={styles.fill}>
      <Input
        size="xs"
        placeholder={placeholder}
        accessibilityLabel={label}
        value={String(value ?? '')}
        keyboardType={filterType === 'number' ? 'numeric' : 'default'}
        onChangeText={(text) => {
          const next = filterType === 'number' ? (text === '' ? '' : parseFloat(text)) : text;
          setValue(next);
          debouncedCommit(next === '' || Number.isNaN(next) ? undefined : next);
        }}
        onBlur={debouncedCommit.flush}
        textInputProps={{ style: [styles.text, { textAlign: TEXT_ALIGN[align] }] }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: {
    width: '100%',
  },
  text: {
    fontSize: 12,
  },
});
