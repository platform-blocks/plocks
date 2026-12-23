import { interpolateColor } from '../../utils/colorScale';
import type { TreemapNode } from './types';

/** An axis-aligned box, in px. */
export interface TreemapRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** One input of `squarify`, placed. */
export interface SquarifiedItem<T> {
  item: T;
  /** Index of the item in the array passed to `squarify` */
  index: number;
  /** The value the tile was sized by */
  value: number;
  rect: TreemapRect;
}

const positive = (value: unknown): number =>
  typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0;

/**
 * Worst aspect ratio in a row of `areas` laid along a side of length `side`
 * (Bruls, Huizing & van Wijk, "Squarified Treemaps").
 */
const worst = (min: number, max: number, sum: number, side: number): number => {
  if (sum <= 0 || side <= 0) return Infinity;
  const s2 = sum * sum;
  const w2 = side * side;
  return Math.max((w2 * max) / s2, s2 / (w2 * min));
};

/**
 * Squarified treemap layout: split `rect` into one tile per item, each with an
 * area proportional to its value and an aspect ratio as close to square as the
 * algorithm can manage. Items are placed largest first; those whose value is not
 * a positive finite number are skipped. The tiles exactly cover `rect`.
 */
export function squarify<T>(items: T[], getValue: (item: T) => number, rect: TreemapRect): SquarifiedItem<T>[] {
  const entries = items
    .map((item, index) => ({ item, index, value: positive(getValue(item)) }))
    .filter((entry) => entry.value > 0)
    // Stable: equal values keep their input order.
    .sort((a, b) => b.value - a.value || a.index - b.index);
  const total = entries.reduce((sum, entry) => sum + entry.value, 0);
  const width = Math.max(0, rect.width);
  const height = Math.max(0, rect.height);
  if (entries.length === 0) return [];
  if (!(width > 0) || !(height > 0) || !(total > 0)) {
    return entries.map((entry) => ({ ...entry, rect: { x: rect.x, y: rect.y, width: 0, height: 0 } }));
  }

  const scale = (width * height) / total;
  const out: SquarifiedItem<T>[] = [];
  // The part of `rect` not yet filled.
  let x = rect.x;
  let y = rect.y;
  let w = width;
  let h = height;

  let start = 0;
  while (start < entries.length) {
    const side = Math.min(w, h);
    let end = start;
    let sum = 0;
    let min = Infinity;
    let max = 0;
    // Grow the row while doing so does not worsen its worst aspect ratio.
    while (end < entries.length) {
      const area = entries[end].value * scale;
      const nextMin = Math.min(min, area);
      const nextMax = Math.max(max, area);
      const nextSum = sum + area;
      if (end > start && worst(nextMin, nextMax, nextSum, side) > worst(min, max, sum, side)) break;
      min = nextMin;
      max = nextMax;
      sum = nextSum;
      end += 1;
    }

    const last = end === entries.length;
    if (w >= h) {
      // A column down the left edge; the last one takes exactly what is left.
      const columnWidth = last ? w : Math.min(w, sum / h);
      let cursor = y;
      for (let i = start; i < end; i += 1) {
        const tileHeight = i === end - 1 ? y + h - cursor : (entries[i].value * scale) / columnWidth;
        out.push({ ...entries[i], rect: { x, y: cursor, width: columnWidth, height: tileHeight } });
        cursor += tileHeight;
      }
      x += columnWidth;
      w -= columnWidth;
    } else {
      // A row along the top edge.
      const rowHeight = last ? h : Math.min(h, sum / w);
      let cursor = x;
      for (let i = start; i < end; i += 1) {
        const tileWidth = i === end - 1 ? x + w - cursor : (entries[i].value * scale) / rowHeight;
        out.push({ ...entries[i], rect: { x: cursor, y, width: tileWidth, height: rowHeight } });
        cursor += tileWidth;
      }
      y += rowHeight;
      h -= rowHeight;
    }
    start = end;
  }
  return out;
}

// --- Hierarchy ----------------------------------------------------------------

/** A node of the resolved hierarchy. */
export interface TreemapTreeNode {
  /** Index path from the top level, e.g. `"0/2/1"`; empty for the root */
  key: string;
  node: TreemapNode;
  /** Own value, or the sum of the children when that is larger */
  value: number;
  color: string;
  /** 0 for the synthetic root, 1 for top-level groups, … */
  depth: number;
  parent: TreemapTreeNode | null;
  /** Children with a positive value, largest first */
  children: TreemapTreeNode[];
  path: TreemapNode[];
}

/** Lightest and strongest blend toward the background among a group's children. */
const TINT_MIN = 0.12;
const TINT_MAX = 0.5;

/**
 * Resolve values bottom-up (a parent sums its children unless its own value is
 * larger) and colors top-down: each top-level group takes a palette slot, and its
 * children are tints of it, the largest child the strongest. Nodes that resolve
 * to zero or less are dropped.
 */
export function buildTreemapTree(data: TreemapNode[], palette: string[], background: string): TreemapTreeNode {
  const root: TreemapTreeNode = {
    key: '',
    node: { name: '' },
    value: 0,
    color: background,
    depth: 0,
    parent: null,
    children: [],
    path: [],
  };

  const resolve = (node: TreemapNode, parent: TreemapTreeNode, index: number): TreemapTreeNode | null => {
    const self: TreemapTreeNode = {
      key: parent.key ? `${parent.key}/${index}` : String(index),
      node,
      value: 0,
      color: node.color ?? (parent.depth === 0 ? palette[index % Math.max(palette.length, 1)] ?? '#888888' : parent.color),
      depth: parent.depth + 1,
      parent,
      children: [],
      path: [...parent.path, node],
    };
    (node.children ?? []).forEach((child, i) => {
      if (!child) return;
      const resolved = resolve(child, self, i);
      if (resolved) self.children.push(resolved);
    });
    const childSum = self.children.reduce((sum, child) => sum + child.value, 0);
    self.value = Math.max(positive(node.value), childSum);
    return self.value > 0 ? self : null;
  };

  (Array.isArray(data) ? data : []).forEach((node, i) => {
    if (!node) return;
    const resolved = resolve(node, root, i);
    if (resolved) root.children.push(resolved);
  });
  root.value = root.children.reduce((sum, child) => sum + child.value, 0);

  // Colors need the sibling ranking, which is only known once values are resolved.
  const paint = (parent: TreemapTreeNode) => {
    parent.children.sort((a, b) => b.value - a.value);
    parent.children.forEach((child, rank) => {
      if (child.node.color == null && parent.depth > 0) {
        const span = Math.max(parent.children.length - 1, 1);
        child.color = interpolateColor(parent.color, background, TINT_MIN + ((TINT_MAX - TINT_MIN) * rank) / span);
      }
      paint(child);
    });
  };
  paint(root);
  return root;
}

// --- Nested layout --------------------------------------------------------------

/** A node of the hierarchy with the box it is drawn in. */
export interface PlacedTreemapNode {
  tree: TreemapTreeNode;
  rect: TreemapRect;
  /** Height of the name strip above the node's children (0 for leaves and unlabelled groups) */
  header: number;
  /** True when the node's children are drawn inside it */
  expanded: boolean;
}

export interface TreemapLayoutOptions {
  /** Space between sibling tiles, in px */
  gap?: number;
  /** Space between a group's edge and its children, in px */
  padding?: number;
  /** Height of the name strip a group of this size gets above its children */
  header?: (tree: TreemapTreeNode, rect: TreemapRect) => number;
}

const inset = (rect: TreemapRect, amount: number, top = amount): TreemapRect => {
  const dx = Math.min(amount, rect.width / 2);
  const dTop = Math.min(top, rect.height);
  const dBottom = Math.min(amount, Math.max(0, rect.height - dTop));
  return { x: rect.x + dx, y: rect.y + dTop, width: rect.width - dx * 2, height: rect.height - dTop - dBottom };
};

/**
 * Lay out the descendants of `focus` inside `rect`. Parents come before their
 * children in the result, so drawing in order paints children on top.
 */
export function layoutTreemap(focus: TreemapTreeNode, rect: TreemapRect, options: TreemapLayoutOptions = {}): PlacedTreemapNode[] {
  const gap = Math.max(0, options.gap ?? 0);
  const padding = Math.max(0, options.padding ?? 0);
  const out: PlacedTreemapNode[] = [];

  const place = (parent: TreemapTreeNode, area: TreemapRect) => {
    // Every tile gives up half a gap on each side; growing the area by the same
    // amount keeps the outer tiles flush with its edges.
    const half = Math.min(gap / 2, area.width / 2, area.height / 2);
    const grown = { x: area.x - half, y: area.y - half, width: area.width + half * 2, height: area.height + half * 2 };
    squarify(parent.children, (child) => child.value, grown).forEach(({ item, rect: cell }) => {
      const tile = inset(cell, half);
      const hasChildren = item.children.length > 0;
      const header = hasChildren ? Math.max(0, options.header?.(item, tile) ?? 0) : 0;
      const inner = hasChildren ? inset(tile, padding, padding + header) : tile;
      const expanded = hasChildren && inner.width > 0 && inner.height > 0;
      out.push({ tree: item, rect: tile, header: expanded ? header : 0, expanded });
      if (expanded) place(item, inner);
    });
  };
  place(focus, rect);
  return out;
}
