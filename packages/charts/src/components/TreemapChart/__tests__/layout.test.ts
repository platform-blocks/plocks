import { buildTreemapTree, layoutTreemap, squarify, type TreemapRect } from '../layout';
import type { TreemapNode } from '../types';

const BOX: TreemapRect = { x: 10, y: 20, width: 600, height: 400 };
const area = (r: TreemapRect) => r.width * r.height;
const value = (v: number) => v;

/** Area two boxes share. */
const overlap = (a: TreemapRect, b: TreemapRect) =>
  Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));

describe('squarify', () => {
  // The example from Bruls, Huizing & van Wijk.
  const VALUES = [6, 6, 4, 3, 2, 2, 1];

  it('gives every item an area proportional to its value', () => {
    const tiles = squarify(VALUES, value, BOX);
    const total = VALUES.reduce((a, b) => a + b, 0);
    expect(tiles).toHaveLength(VALUES.length);
    tiles.forEach((tile) => {
      expect(area(tile.rect)).toBeCloseTo((tile.value / total) * area(BOX), 6);
    });
  });

  it('covers the box exactly, without overlaps', () => {
    const tiles = squarify(VALUES, value, BOX);
    expect(tiles.reduce((sum, tile) => sum + area(tile.rect), 0)).toBeCloseTo(area(BOX), 6);
    tiles.forEach((tile) => {
      expect(tile.rect.x).toBeGreaterThanOrEqual(BOX.x - 1e-9);
      expect(tile.rect.y).toBeGreaterThanOrEqual(BOX.y - 1e-9);
      expect(tile.rect.x + tile.rect.width).toBeLessThanOrEqual(BOX.x + BOX.width + 1e-9);
      expect(tile.rect.y + tile.rect.height).toBeLessThanOrEqual(BOX.y + BOX.height + 1e-9);
    });
    for (let i = 0; i < tiles.length; i += 1) {
      for (let j = i + 1; j < tiles.length; j += 1) expect(overlap(tiles[i].rect, tiles[j].rect)).toBeLessThan(1e-6);
    }
  });

  it('reproduces the published layout of the paper example', () => {
    // 6x4 box: 6 and 6 stacked in a 3-wide column, then 4 and 3 in a row, …
    const tiles = squarify(VALUES, value, { x: 0, y: 0, width: 6, height: 4 });
    expect(tiles[0].rect).toEqual({ x: 0, y: 0, width: 3, height: 2 });
    expect(tiles[1].rect).toEqual({ x: 0, y: 2, width: 3, height: 2 });
    expect(tiles[2].rect.x).toBeCloseTo(3);
    expect(tiles[2].rect.width).toBeCloseTo(12 / 7);
    expect(tiles[2].rect.height).toBeCloseTo(7 / 3);
    expect(tiles[3].rect.x).toBeCloseTo(3 + 12 / 7);
  });

  it('keeps aspect ratios reasonable where slice-and-dice would not', () => {
    const tiles = squarify(VALUES, value, BOX);
    const ratios = tiles.map(({ rect }) => Math.max(rect.width / rect.height, rect.height / rect.width));
    expect(Math.max(...ratios)).toBeLessThan(3);
    // Slicing the same box into vertical strips gives the smallest item a 9.6:1 sliver.
    expect(ratios.reduce((a, b) => a + b, 0) / ratios.length).toBeLessThan(1.8);
  });

  it('keeps equal values near square', () => {
    const tiles = squarify(Array.from({ length: 16 }, () => 1), value, { x: 0, y: 0, width: 400, height: 400 });
    tiles.forEach(({ rect }) => {
      expect(rect.width).toBeCloseTo(100, 6);
      expect(rect.height).toBeCloseTo(100, 6);
    });
  });

  it('places largest first and reports each item with its input index', () => {
    const items = [{ id: 'small', v: 1 }, { id: 'big', v: 9 }, { id: 'mid', v: 4 }];
    const tiles = squarify(items, (item) => item.v, BOX);
    expect(tiles.map((tile) => tile.item.id)).toEqual(['big', 'mid', 'small']);
    expect(tiles.map((tile) => tile.index)).toEqual([1, 2, 0]);
    expect(tiles[0].rect.x).toBe(BOX.x);
    expect(tiles[0].rect.y).toBe(BOX.y);
  });

  it('skips zero, negative and non-finite values', () => {
    const tiles = squarify([5, 0, -3, NaN, Infinity, 5], value, BOX);
    expect(tiles.map((tile) => tile.index)).toEqual([0, 5]);
    expect(tiles.reduce((sum, tile) => sum + area(tile.rect), 0)).toBeCloseTo(area(BOX), 6);
  });

  it('returns nothing for no usable items and empty tiles for an empty box', () => {
    expect(squarify([], value, BOX)).toEqual([]);
    expect(squarify([0, -1], value, BOX)).toEqual([]);
    const flat = squarify([1, 2], value, { x: 5, y: 5, width: 0, height: 100 });
    expect(flat.map((tile) => area(tile.rect))).toEqual([0, 0]);
  });

  it('gives a single item the whole box', () => {
    expect(squarify([42], value, BOX)[0].rect).toEqual(BOX);
  });
});

const TREE: TreemapNode[] = [
  { name: 'A', children: [{ name: 'A1', value: 30 }, { name: 'A2', value: 10 }, { name: 'A0', value: 0 }] },
  { name: 'B', value: 20, color: '#ff0000' },
  { name: 'Gone', value: -5 },
  { name: 'Empty', children: [] },
];

describe('buildTreemapTree', () => {
  const tree = buildTreemapTree(TREE, ['#111111', '#222222'], '#ffffff');

  it('sums children, drops nodes without a positive value and sorts largest first', () => {
    expect(tree.value).toBe(60);
    expect(tree.children.map((child) => [child.node.name, child.value, child.key])).toEqual([
      ['A', 40, '0'],
      ['B', 20, '1'],
    ]);
    expect(tree.children[0].children.map((child) => child.key)).toEqual(['0/0', '0/1']);
  });

  it('colors groups from the palette by input position and tints their children', () => {
    const [a, b] = tree.children;
    expect(a.color).toBe('#111111');
    expect(b.color).toBe('#ff0000');
    const [a1, a2] = a.children;
    expect(a1.color).not.toBe(a.color);
    expect(a2.color).not.toBe(a1.color);
  });

  it('lets a parent value larger than its children stand', () => {
    const t = buildTreemapTree([{ name: 'P', value: 100, children: [{ name: 'c', value: 25 }] }], ['#000000'], '#ffffff');
    expect(t.children[0].value).toBe(100);
  });
});

describe('layoutTreemap', () => {
  const tree = buildTreemapTree(TREE, ['#111111', '#222222'], '#ffffff');
  const find = (placed: ReturnType<typeof layoutTreemap>, key: string) => placed.find((p) => p.tree.key === key)!;

  it('nests children inside their group and keeps sibling areas proportional', () => {
    const placed = layoutTreemap(tree, BOX);
    expect(placed.map((p) => p.tree.key)).toEqual(['0', '0/0', '0/1', '1']);
    const group = find(placed, '0').rect;
    expect(area(group) / area(find(placed, '1').rect)).toBeCloseTo(2, 6);
    expect(area(find(placed, '0/0').rect) / area(find(placed, '0/1').rect)).toBeCloseTo(3, 6);
    expect(area(find(placed, '0/0').rect) + area(find(placed, '0/1').rect)).toBeCloseTo(area(group), 6);
  });

  it('separates siblings by the gap while outer tiles stay flush with the box', () => {
    const placed = layoutTreemap(tree, BOX, { gap: 8 });
    const a = find(placed, '0').rect;
    const b = find(placed, '1').rect;
    expect(a.x).toBeCloseTo(BOX.x, 6);
    expect(b.x + b.width).toBeCloseTo(BOX.x + BOX.width, 6);
    expect(b.x - (a.x + a.width)).toBeCloseTo(8, 6);
    expect(a.height).toBeCloseTo(BOX.height, 6);
  });

  it('insets children by the padding and the group header', () => {
    const placed = layoutTreemap(tree, BOX, { padding: 5, header: () => 20 });
    const group = find(placed, '0');
    expect(group.header).toBe(20);
    expect(find(placed, '1').header).toBe(0);
    const kids = [find(placed, '0/0').rect, find(placed, '0/1').rect];
    expect(Math.min(...kids.map((r) => r.x))).toBeCloseTo(group.rect.x + 5, 6);
    expect(Math.min(...kids.map((r) => r.y))).toBeCloseTo(group.rect.y + 25, 6);
    expect(Math.max(...kids.map((r) => r.y + r.height))).toBeCloseTo(group.rect.y + group.rect.height - 5, 6);
  });

  it('lays out only the subtree of the node in view', () => {
    const placed = layoutTreemap(tree.children[0], BOX);
    expect(placed.map((p) => p.tree.key)).toEqual(['0/0', '0/1']);
    expect(placed.reduce((sum, p) => sum + area(p.rect), 0)).toBeCloseTo(area(BOX), 6);
  });

  it('does not expand a group too small to hold its children', () => {
    const placed = layoutTreemap(tree, { x: 0, y: 0, width: 30, height: 8 }, { padding: 10 });
    expect(find(placed, '0').expanded).toBe(false);
    expect(placed.map((p) => p.tree.key)).toEqual(['0', '1']);
  });
});
