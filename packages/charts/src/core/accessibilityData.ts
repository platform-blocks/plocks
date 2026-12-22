export interface ChartDataRow {
  label: string;
  values: Record<string, string | number>;
}

export interface ChartAccessibilityOptions {
  /** Override the generated summary, e.g. to explain the trend. */
  summary?: string;
  /** Alternative data for custom formats. Original, unsampled data is used by default. */
  rows?: ChartDataRow[];
  /** Localized labels for the data explorer. */
  labels?: Partial<{ show: string; hide: string; previous: string; next: string; data: string; empty: string; position: (index: number, total: number) => string }>;
  /** Called when keyboard, touch or assistive technology selects a data row. */
  onSelect?: (row: ChartDataRow, index: number) => void;
}

const OMIT = new Set(['id', 'color', 'fill', 'stroke', 'visible', 'disabled', 'label', 'name', 'children', 'data']);
const object = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value);

/** Normalize point, category, matrix, distribution, hierarchy and graph inputs. */
export function chartDataRows(props: Record<string, unknown>): ChartDataRow[] {
  const rows: ChartDataRow[] = [];
  const visit = (value: unknown, path: string, ancestors: Set<unknown>) => {
    if (value == null || ancestors.has(value)) return;
    if (Array.isArray(value)) {
      value.forEach((entry, index) => visit(entry, path ? `${path} / ${index + 1}` : String(index + 1), new Set([...ancestors, value])));
    } else if (object(value)) {
      const label = String(value.label ?? value.name ?? value.category ?? value.date ?? path);
      const values: ChartDataRow['values'] = {};
      for (const [key, field] of Object.entries(value)) {
        if (!OMIT.has(key) && (typeof field === 'string' || typeof field === 'number')) values[key] = field;
      }
      if (Object.keys(values).length) rows.push({ label: path && label !== path ? `${path}: ${label}` : label, values });
      for (const [key, field] of Object.entries(value)) {
        if (Array.isArray(field) || object(field)) {
          if (!['style', 'metadata', 'appearance'].includes(key)) visit(field, `${label} / ${key}`, new Set([...ancestors, value]));
        }
      }
    } else if (typeof value === 'number' || typeof value === 'string') {
      rows.push({ label: path, values: { value } });
    }
  };
  for (const key of ['series', 'data', 'nodes', 'links']) {
    if (props[key] != null) visit(props[key], key === 'data' ? '' : key, new Set());
  }
  if (props.value != null && props.data == null) visit({ value: props.value, target: props.target, ranges: props.ranges }, 'Value', new Set());
  return rows;
}

export const describeChartRow = (row: ChartDataRow): string =>
  `${row.label}: ${Object.entries(row.values).map(([key, value]) => `${key} ${value}`).join(', ')}`;
