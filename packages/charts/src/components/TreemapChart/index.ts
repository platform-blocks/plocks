import { withChartAutoSize } from '../../core/autoSize';
import { TreemapChart as TreemapChartBase } from './TreemapChart';

/**
 * Fills the width it is given — see `withChartAutoSize`. The unwrapped component
 * is `TreemapChartBase`.
 */
export const TreemapChart = withChartAutoSize(TreemapChartBase, { width: 480, height: 320 });
export default TreemapChart;

export { buildTreemapTree, layoutTreemap, squarify } from './layout';
export type { PlacedTreemapNode, SquarifiedItem, TreemapLayoutOptions, TreemapRect, TreemapTreeNode } from './layout';
export type { TreemapChartProps, TreemapChartTile, TreemapNode } from './types';
