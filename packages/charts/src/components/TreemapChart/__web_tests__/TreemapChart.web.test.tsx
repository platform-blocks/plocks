import React from 'react';
import { act, fireEvent, render } from '@testing-library/react';

import { PlocksProvider } from '../../../../../ui/src/core/theme/PlocksProvider';
import { expectChartDemo } from '../../../__web_tests__/chartDemoHarness';
import { ChartThemeProvider } from '../../../theme/ChartThemeContext';
import { Demo } from '../demos/basic';
import { TreemapChart as AutoSizedTreemapChart } from '../index';
import { readableOn, TreemapChart } from '../TreemapChart';
import type { TreemapChartProps, TreemapNode } from '../types';

test('renders its published demo as web SVG with visible marks', () => {
  expectChartDemo(Demo, 'Revenue by product');
});

const W = 416;
const H = 316;
/** The chart keeps an 8px margin, so the tiles get a 400x300 box. */
const PLOT_AREA = 400 * 300;

const TREE: TreemapNode[] = [
  {
    name: 'Alpha',
    children: [
      { name: 'A1', children: [{ name: 'A1x', value: 20 }, { name: 'A1y', value: 10 }] },
      { name: 'A2', value: 10 },
    ],
  },
  { name: 'Beta', value: 20, color: '#ff0000' },
];

const renderChart = (props: Partial<TreemapChartProps> = {}) =>
  render(
    <PlocksProvider>
      <ChartThemeProvider>
        <TreemapChart w={W} h={H} data={TREE} gap={0} withLabels={false} disableAnimation {...props} />
      </ChartThemeProvider>
    </PlocksProvider>
  );

const tiles = (container: HTMLElement) =>
  Array.from(container.querySelectorAll<SVGRectElement>('rect[data-testid^="treemap-tile-"]'));
const keys = (container: HTMLElement) => tiles(container).map((t) => t.getAttribute('data-testid')!.replace('treemap-tile-', '')).sort();
const tile = (container: HTMLElement, key: string) =>
  container.querySelector<SVGRectElement>(`rect[data-testid="treemap-tile-${key}"]`)!;
const num = (el: Element, attr: string) => Number(el.getAttribute(attr));
const areaOf = (el: Element) => num(el, 'width') * num(el, 'height');
const center = (el: Element) => ({
  clientX: num(el, 'x') + num(el, 'width') / 2,
  clientY: num(el, 'y') + num(el, 'height') / 2,
});

/** jsdom has no PointerEvent, so send a MouseEvent under the pointer event's name. */
const pointer = (target: Element, type: 'pointerdown' | 'pointerup', point: { clientX: number; clientY: number }) => {
  const event = new MouseEvent(type, { bubbles: true, cancelable: true, ...point });
  Object.defineProperty(event, 'pointerType', { value: 'mouse' });
  Object.defineProperty(event, 'pointerId', { value: 1 });
  act(() => {
    target.dispatchEvent(event);
  });
};
const surfaceOf = (container: HTMLElement) => container.querySelector('[data-testid="treemap-gesture-surface"]')!;
const press = (container: HTMLElement, point: { clientX: number; clientY: number }) => {
  pointer(surfaceOf(container), 'pointerdown', point);
  pointer(surfaceOf(container), 'pointerup', point);
};

test('draws one tile per leaf, sized in proportion to its value', () => {
  const { container } = renderChart();
  expect(keys(container)).toEqual(['0/0/0', '0/0/1', '0/1', '1']);
  // 20 + 10 + 10 + 20 = 60
  expect(areaOf(tile(container, '0/0/0'))).toBeCloseTo((PLOT_AREA * 20) / 60, 3);
  expect(areaOf(tile(container, '0/0/1'))).toBeCloseTo((PLOT_AREA * 10) / 60, 3);
  expect(areaOf(tile(container, '1'))).toBeCloseTo((PLOT_AREA * 20) / 60, 3);
  expect(tiles(container).reduce((sum, t) => sum + areaOf(t), 0)).toBeCloseTo(PLOT_AREA, 3);
});

test('paints groups when padding or a name strip shows them', () => {
  const padded = renderChart({ padding: 4 });
  expect(keys(padded.container)).toEqual(['0', '0/0', '0/0/0', '0/0/1', '0/1', '1']);
  const group = tile(padded.container, '0');
  const child = tile(padded.container, '0/1');
  expect(num(child, 'x')).toBeGreaterThanOrEqual(num(group, 'x') + 4 - 1e-6);
  padded.unmount();

  const labelled = renderChart({ withLabels: true });
  expect(labelled.container.querySelector('[data-testid="treemap-label-0"]')?.textContent).toBe('Alpha');
  expect(tile(labelled.container, '0')).not.toBeNull();
});

test('colors groups from the palette and tints their tiles; explicit colors win', () => {
  const { container } = renderChart({ colors: ['#0000ff', '#00ff00'] });
  expect(tile(container, '1').getAttribute('fill')).toBe('#ff0000');
  const a1x = tile(container, '0/0/0').getAttribute('fill')!;
  const a2 = tile(container, '0/1').getAttribute('fill')!;
  // Tints of the first palette color: blue stays the dominant channel.
  [a1x, a2].forEach((fill) => {
    expect(fill).not.toBe('#0000ff');
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(fill.slice(i, i + 2), 16));
    expect(b).toBeGreaterThan(r);
    expect(b).toBeGreaterThan(g);
  });
});

test('labels tiles with name and value where they fit and omits them from slivers', () => {
  const { container } = renderChart({
    withLabels: true,
    data: [{ name: 'Big', value: 500 }, { name: 'Sliver', value: 1 }],
    valueFormatter: (value) => `${value} GB`,
  });
  expect(container.querySelector('[data-testid="treemap-label-0"]')?.textContent).toBe('Big');
  expect(container.querySelector('[data-testid="treemap-value-0"]')?.textContent).toBe('500 GB');
  expect(container.querySelector('[data-testid="treemap-label-1"]')).toBeNull();
  expect(tiles(container)).toHaveLength(2);
});

test('withValues={false} leaves the value line out and labelColor overrides the contrast pick', () => {
  const { container } = renderChart({
    withLabels: true,
    withValues: false,
    labelColor: '#123456',
    data: [{ name: 'Big', value: 500 }],
  });
  expect(container.querySelector('[data-testid="treemap-value-0"]')).toBeNull();
  expect(container.querySelector('[data-testid="treemap-label-0"]')?.getAttribute('fill')).toBe('#123456');
});

test('picks dark text on light tiles and white on dark ones', () => {
  expect(readableOn('#ffee88')).toBe('#1f2937');
  expect(readableOn('#1a1a40')).toBe('#ffffff');
  const { container } = renderChart({
    withLabels: true,
    data: [{ name: 'Light', value: 5, color: '#ffee88' }, { name: 'Dark', value: 5, color: '#1a1a40' }],
  });
  expect(container.querySelector('[data-testid="treemap-label-0"]')?.getAttribute('fill')).toBe('#1f2937');
  expect(container.querySelector('[data-testid="treemap-label-1"]')?.getAttribute('fill')).toBe('#ffffff');
});

test('skips zero and negative values', () => {
  const { container } = renderChart({ data: [{ name: 'A', value: 3 }, { name: 'Z', value: 0 }, { name: 'N', value: -4 }] });
  expect(keys(container)).toEqual(['0']);
  expect(areaOf(tile(container, '0'))).toBeCloseTo(PLOT_AREA, 3);
});

test('describes its top-level groups and their shares to assistive technology', () => {
  const generated = renderChart();
  expect(generated.getByRole('img').getAttribute('aria-label')).toBe('Alpha 67%, Beta 33%');
  generated.unmount();

  const custom = renderChart({ accessibilityLabel: 'Team budget' });
  expect(custom.getByRole('img').getAttribute('aria-label')).toBe('Team budget');
});

test('the exported chart carries the shared data explorer', () => {
  const { getByText, getAllByText } = render(
    <PlocksProvider>
      <ChartThemeProvider>
        <AutoSizedTreemapChart w={W} h={H} data={TREE} disableAnimation />
      </ChartThemeProvider>
    </PlocksProvider>
  );
  fireEvent.click(getByText('View data'));
  expect(getAllByText(/A1x/).length).toBeGreaterThan(0);
});

test('hovering a tile keeps it lit and dims the rest', () => {
  const { container } = renderChart();
  pointer(surfaceOf(container), 'pointerdown', center(tile(container, '0/0/1')));
  const opacity = (key: string) => Number(tile(container, key).getAttribute('opacity'));
  expect(opacity('0/0/1')).toBe(1);
  expect(opacity('0/0/0')).toBeLessThan(1);
  expect(opacity('1')).toBeLessThan(1);
});

test('reports a pressed tile with its node and path', () => {
  const onNodePress = jest.fn();
  const onDataPointPress = jest.fn();
  const { container } = renderChart({ onNodePress, onDataPointPress });
  press(container, center(tile(container, '0/0/1')));
  expect(onNodePress).toHaveBeenCalledTimes(1);
  const [node, path] = onNodePress.mock.calls[0];
  expect(node.name).toBe('A1y');
  expect(path.map((n: TreemapNode) => n.name)).toEqual(['Alpha', 'A1', 'A1y']);
  const arg = onDataPointPress.mock.calls[0][0];
  expect(arg).toMatchObject({ name: 'A1y', value: 10, depth: 3, parentValue: 30, total: 60, hasChildren: false });
  expect(arg.shareOfParent).toBeCloseTo(1 / 3);
});

test('zoomOnClick drills into the pressed group and the breadcrumb goes back up', () => {
  const onZoomChange = jest.fn();
  const { container, getByRole, queryByRole } = renderChart({ zoomOnClick: true, onZoomChange });
  const crumbs = () => container.querySelector('[data-testid="treemap-breadcrumb"]')!.textContent;
  expect(crumbs()).toBe('All');
  expect(queryByRole('img')).toBeNull();

  // One level at a time: pressing a deep tile opens its top-level group first.
  press(container, center(tile(container, '0/0/1')));
  expect(keys(container)).toEqual(['0/0/0', '0/0/1', '0/1']);
  expect(crumbs()).toBe('All›Alpha');
  expect(onZoomChange).toHaveBeenLastCalledWith(TREE[0], [TREE[0]]);
  // Alpha's tiles now fill the box under the breadcrumb.
  expect(tiles(container).reduce((sum, t) => sum + areaOf(t), 0)).toBeCloseTo(400 * (300 - 32), 3);

  press(container, center(tile(container, '0/0/1')));
  expect(keys(container)).toEqual(['0/0/0', '0/0/1']);
  expect(crumbs()).toBe('All›Alpha›A1');

  // A leaf has nowhere to drill to.
  press(container, center(tile(container, '0/0/0')));
  expect(crumbs()).toBe('All›Alpha›A1');

  fireEvent.click(getByRole('button', { name: 'Back to Alpha' }));
  expect(keys(container)).toEqual(['0/0/0', '0/0/1', '0/1']);

  fireEvent.click(getByRole('button', { name: 'Back to All' }));
  expect(keys(container)).toEqual(['0/0/0', '0/0/1', '0/1', '1']);
  expect(onZoomChange).toHaveBeenLastCalledWith(null, []);
});

test('disabled turns interaction off', () => {
  const onNodePress = jest.fn();
  const { container } = renderChart({ disabled: true, onNodePress });
  expect(container.querySelector('[data-testid="treemap-gesture-surface"]')).toBeNull();
});
