import type { BaseChartProps, ChartInteractionCallbacks, ChartLegend, ChartTooltip } from '../../types/base';

/** One node of the hierarchy. */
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

/** A node as resolved by the chart, passed to tooltips and interactions. */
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

export interface TreemapChartProps extends BaseChartProps, ChartInteractionCallbacks<TreemapChartTile> {
  /** Top-level groups; each one's children are drawn as tiles inside it */
  data: TreemapNode[];
  /**
   * Space between sibling tiles, in px
   * @default 2
   */
  gap?: number;
  /**
   * Space between a group's edge and the tiles inside it, in px
   * @default 0
   */
  padding?: number;
  /**
   * Corner radius of every tile, in px. Defaults to the chart theme's radius, capped at 6.
   */
  radius?: number;
  /** Colors of the top-level groups, in order. Defaults to the chart theme's palette. */
  colors?: string[];
  /**
   * Write each node's name inside its tile, and each group's name in a strip above
   * its children. A name that does not fit is shortened, then left out.
   * @default true
   */
  withLabels?: boolean;
  /**
   * Write the value under the name in tiles tall enough for a second line
   * @default true
   */
  withValues?: boolean;
  /** Text color of labels. Defaults to dark or white, whichever reads on the tile. */
  labelColor?: string;
  /** Font size of labels. Defaults to the chart theme's `xs` size plus one. */
  labelFontSize?: number;
  /** Formats values in labels and the tooltip */
  valueFormatter?: (value: number) => string;
  /**
   * Pressing a tile drills into the group it belongs to; a breadcrumb above the
   * tiles goes back up.
   * @default false
   */
  zoomOnClick?: boolean;
  /**
   * Breadcrumb label of the top level when `zoomOnClick` is on
   * @default 'All'
   */
  rootLabel?: string;
  /** Called when `zoomOnClick` changes the group in view; `null` at the top level */
  onZoomChange?: (node: TreemapNode | null, path: TreemapNode[]) => void;
  /** Called when a tile is pressed, with the node and its path from the top level */
  onNodePress?: (node: TreemapNode, path: TreemapNode[]) => void;
  /** Legend of the top-level groups. Hidden unless `show` is true. */
  legend?: ChartLegend;
  /** Tooltip configuration; `formatter` receives the resolved tile */
  tooltip?: ChartTooltip<TreemapChartTile>;
  /**
   * Skip the fade when the chart mounts or zooms. Always skipped when the device
   * asks for reduced motion.
   * @default false
   */
  disableAnimation?: boolean;
}
