# Line Chart

Basic line chart visualization component.

## Metadata

- Import: `import { LineChart } from '@plocks/charts';`
- Since: 0.1.0
- Docs: https://plocks.dev/charts/LineChart
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/Line Chart

## Props

- `series` (required): LineChartSeries[]

## Types

```ts
export interface LineChartSeries {
  id?: string;
  data: ChartDataPoint[];
}
```

## Examples

### Basics
