# Treemap Chart

Show a hierarchy as nested tiles, each sized by its value and grouped by color.

## Metadata

- Import: `import { TreemapChart } from '@plocks/charts';`
- Install: `npm install @plocks/charts` — a separate package from `@plocks/ui`
- Since: 0.5.0
- Tags: chart, treemap, hierarchy, part-to-whole, squarified
- Docs: https://plocks.dev/charts/TreemapChart
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/charts/src/components/TreemapChart

## Props

- `data` (required): TreemapNode[] — Top-level groups; each one's children are drawn as tiles inside it
- `gap`: number = 2 — Space between sibling tiles, in px
- `padding`: number = 0 — Space between a group's edge and the tiles inside it, in px
- `radius`: number — Corner radius of every tile, in px. Defaults to the chart theme's radius, capped at 6.
- `colors`: string[] — Colors of the top-level groups, in order. Defaults to the chart theme's palette.
- `withLabels`: boolean = true — Write each node's name inside its tile, and each group's name in a strip above its children. A name that does not fit is shortened, then left out.
- `withValues`: boolean = true — Write the value under the name in tiles tall enough for a second line
- `labelColor`: string — Text color of labels. Defaults to dark or white, whichever reads on the tile.
- `labelFontSize`: number — Font size of labels. Defaults to the chart theme's `xs` size plus one.
- `valueFormatter`: (value: number) => string — Formats values in labels and the tooltip
- `zoomOnClick`: boolean = false — Pressing a tile drills into the group it belongs to; a breadcrumb above the tiles goes back up.
- `rootLabel`: string = 'All' — Breadcrumb label of the top level when `zoomOnClick` is on
- `onZoomChange`: (node: TreemapNode | null, path: TreemapNode[]) => void — Called when `zoomOnClick` changes the group in view; `null` at the top level
- `onNodePress`: (node: TreemapNode, path: TreemapNode[]) => void — Called when a tile is pressed, with the node and its path from the top level
- `legend`: ChartLegend — Legend of the top-level groups. Hidden unless `show` is true.
- `tooltip`: ChartTooltip<TreemapChartTile> — Tooltip configuration; `formatter` receives the resolved tile
- `disableAnimation`: boolean = false — Skip the fade when the chart mounts or zooms. Always skipped when the device asks for reduced motion.

Also accepts the shared props — chart (`accessibility` `w` `h` `aspectRatio` `maw` `miw` `mah` `mih` `testID` `style` `accessibilityLabel` `accessibilityHint` `accessibilityRole` `accessible` `importantForAccessibility` `animationDuration` `animationEasing` `disabled` `title` `subtitle` `useOwnInteractionProvider` `suppressPopover`), chart events (`onPress` `onDataPointPress`), spacing (`m` `mt` `mr` `mb` `ml` `mx` `my` `p` `pt` `pr` `pb` `pl` `px` `py`): https://plocks.dev/llms/guides/shared-props.md

## Types

```ts
export interface TreemapNode {
  /** Display name, shown in labels, the tooltip path, the breadcrumb and the legend */
  name: string;
  /**
   * Size of the node. Leaves need one; a parent takes the sum of its children
   * unless its own value is larger. Zero, negative and non-finite values are skipped.
   */
  value?: number;
  /** Color override. Descendants without their own color take a tint of it. */
  color?: string;
  /** Child nodes, drawn as tiles inside this one */
  children?: TreemapNode[];
  /** Arbitrary metadata forwarded through interactions */
  data?: any;
}

export interface TreemapChartTile {
  /** Stable key: the node's index path from the top level, e.g. `"0/2/1"` */
  key: string;
  /** The node's name */
  name: string;
  /** Resolved value: the node's own value, or the sum of its children */
  value: number;
  /** Resolved fill color */
  color: string;
  /** 1 for top-level groups, 2 for their children, … */
  depth: number;
  /** The node as passed in `data` */
  node: TreemapNode;
  /** The nodes from the top-level group down to this one, inclusive */
  path: TreemapNode[];
  /** Value of the parent (the whole chart's total for a top-level group) */
  parentValue: number;
  /** Sum of every top-level group */
  total: number;
  /** Share of `parentValue`, 0–1 */
  shareOfParent: number;
  /** Share of `total`, 0–1 */
  shareOfTotal: number;
  /** Whether the node has children with a value */
  hasChildren: boolean;
  /** The node's `data` */
  data?: any;
}
```

## Examples

### Basics

Each tile's area is proportional to its value. Tiles are placed largest first and kept as close to square as the layout allows.

```tsx
import { TreemapChart } from '@plocks/charts';

import { REVENUE } from './data';

export function Demo() {
  return <TreemapChart title="Revenue by product" data={REVENUE} valueFormatter={(value) => `$${value}M`} />;
}
```

`data.ts`

```ts
import type { TreemapNode } from '@plocks/charts';

export const REVENUE: TreemapNode[] = [
  { name: 'Search', value: 162 },
  { name: 'Cloud', value: 96 },
  { name: 'Video', value: 58 },
  { name: 'Devices', value: 41 },
  { name: 'Subscriptions', value: 34 },
  { name: 'Maps', value: 12 },
  { name: 'Other', value: 7 },
];
```

### Nested groups

Nodes with `children` become groups: each top-level group takes a color from the palette and its tiles are tints of it. `padding` insets the tiles from their group.

```tsx
import { TreemapChart } from '@plocks/charts';

import { DISK_USAGE } from './data';

export function Demo() {
  return (
    <TreemapChart
      data={DISK_USAGE}
      padding={3}
      valueFormatter={(value) => `${value} GB`}
      legend={{ show: true }}
      h={360}
    />
  );
}
```

`data.ts`

```ts
import type { TreemapNode } from '@plocks/charts';

export const DISK_USAGE: TreemapNode[] = [
  {
    name: 'Media',
    children: [
      {
        name: 'Photos',
        children: [
          { name: '2023', value: 24 },
          { name: '2024', value: 31 },
          { name: '2025', value: 17 },
        ],
      },
      { name: 'Videos', value: 26 },
      { name: 'Music', value: 9 },
    ],
  },
  {
    name: 'Apps',
    children: [
      { name: 'Xcode', value: 12 },
      { name: 'Photoshop', value: 4 },
      { name: 'Chrome', value: 1.5 },
      { name: 'Slack', value: 1 },
    ],
  },
  {
    name: 'Documents',
    children: [
      { name: 'Projects', value: 18 },
      { name: 'PDFs', value: 3 },
      { name: 'Sheets', value: 1 },
    ],
  },
  { name: 'System', value: 22 },
  { name: 'Downloads', value: 7 },
];
```

### Zoom on click

With `zoomOnClick`, pressing a tile drills into its group. The breadcrumb above the tiles goes back up.

```tsx
import { TreemapChart } from '@plocks/charts';

import { DISK_USAGE } from './data';

export function Demo() {
  return <TreemapChart data={DISK_USAGE} zoomOnClick valueFormatter={(value) => `${value} GB`} h={360} />;
}
```

`data.ts` is the same file shown under “Nested groups” above.
