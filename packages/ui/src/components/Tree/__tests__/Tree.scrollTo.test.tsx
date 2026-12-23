import React, { createRef } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { act, render } from '@testing-library/react-native';

import { resetOptionalModuleCache, resolveOptionalModule } from '../../../utils/optionalModule';
import { Tree } from '../Tree';
import { alignScrollOffset } from '../treeUtils';
import type { TreeController, TreeNode, TreeScrollable } from '../types';

const DATA: TreeNode[] = [
  {
    id: 'src',
    label: 'src',
    children: [
      {
        id: 'components',
        label: 'components',
        children: [
          { id: 'button', label: 'Button.tsx' },
          { id: 'tree', label: 'Tree.tsx' },
        ],
      },
      { id: 'index', label: 'index.ts' },
    ],
  },
  { id: 'readme', label: 'README.md' },
];

describe('Tree controller', () => {
  it('getNodePath returns the ancestor ids ending in the node', () => {
    const controller = createRef<TreeController>();
    render(<Tree data={DATA} controllerRef={controller} />);
    expect(controller.current!.getNodePath('tree')).toEqual(['src', 'components', 'tree']);
    expect(controller.current!.getNodePath('readme')).toEqual(['readme']);
    expect(controller.current!.getNodePath('missing')).toEqual([]);
  });

  it('keeps one identity for its methods across renders', () => {
    const controller = createRef<TreeController>();
    const view = render(<Tree data={DATA} controllerRef={controller} />);
    const { getNodePath, scrollTo } = controller.current!;
    view.rerender(<Tree data={DATA} controllerRef={controller} striped />);
    expect(controller.current!.getNodePath).toBe(getNodePath);
    expect(controller.current!.scrollTo).toBe(scrollTo);
  });

  it('scrollTo opens every branch above the node', () => {
    const controller = createRef<TreeController>();
    const onExpandedIdsChange = jest.fn();
    const view = render(
      <Tree data={DATA} controllerRef={controller} useAnimations={false} onExpandedIdsChange={onExpandedIdsChange} />
    );
    expect(view.queryByText('Tree.tsx')).toBeNull();

    act(() => controller.current!.scrollTo('tree'));
    expect(view.getByText('Tree.tsx')).toBeTruthy();
    expect(onExpandedIdsChange).toHaveBeenLastCalledWith(['src', 'components']);

    // Unknown ids change nothing.
    act(() => controller.current!.scrollTo('missing'));
    expect(onExpandedIdsChange).toHaveBeenCalledTimes(1);
  });

  it('plain tree on native: measures the row and scrolls the given ScrollView', () => {
    const controller = createRef<TreeController>();
    const content = {};
    const scrollTo = jest.fn();
    const scrollRef = {
      current: {
        scrollTo,
        getInnerViewRef: () => content,
        getNativeScrollRef: () => ({
          measureInWindow: (cb: (x: number, y: number, w: number, h: number) => void) => cb(0, 100, 320, 400),
        }),
      } as TreeScrollable,
    };
    // Every host view in the test renderer shares these measuring mocks.
    const measureLayout = jest
      .spyOn(View.prototype as any, 'measureLayout')
      .mockImplementation((...args: any[]) => args[1](0, 900, 320, 32));
    const measureInWindow = jest
      .spyOn(View.prototype as any, 'measureInWindow')
      .mockImplementation((...args: any[]) => args[0](0, 1000, 320, 32));

    try {
      render(<Tree data={DATA} controllerRef={controller} scrollRef={scrollRef} useAnimations={false} />);
      act(() => controller.current!.scrollTo('tree', { align: 'start', animated: false }));
      expect(measureLayout.mock.calls[0][0]).toBe(content);
      expect(scrollTo).toHaveBeenLastCalledWith({ y: 900, animated: false });

      // Row sits 900px below the viewport top (1000 - 100) in a 400px viewport.
      act(() => controller.current!.scrollTo('tree', { align: 'end', animated: false }));
      expect(scrollTo).toHaveBeenLastCalledWith({ y: 900 - (400 - 32), animated: false });
    } finally {
      measureLayout.mockRestore();
      measureInWindow.mockRestore();
    }
  });

  it('virtualized: seeks the row by index with the alignment as viewPosition', () => {
    resetOptionalModuleCache();
    resolveOptionalModule('@shopify/flash-list', { loader: () => null });
    const scrollToIndex = jest.spyOn(FlatList.prototype, 'scrollToIndex').mockImplementation(() => undefined);
    try {
      const controller = createRef<TreeController>();
      render(<Tree data={DATA} virtualized controllerRef={controller} />);

      act(() => controller.current!.scrollTo('tree', { align: 'end', animated: false }));
      // Visible rows once the branches open: src, components, button, tree, …
      expect(scrollToIndex).toHaveBeenLastCalledWith({ index: 3, animated: false, viewPosition: 1 });

      act(() => controller.current!.scrollTo('readme'));
      expect(scrollToIndex).toHaveBeenLastCalledWith({ index: 5, animated: true, viewPosition: 0.5 });
    } finally {
      scrollToIndex.mockRestore();
      resetOptionalModuleCache();
    }
  });

  it('controlled expansion: waits for the parent to open the branches', () => {
    const scrollToIndex = jest.spyOn(FlatList.prototype, 'scrollToIndex').mockImplementation(() => undefined);
    resetOptionalModuleCache();
    resolveOptionalModule('@shopify/flash-list', { loader: () => null });
    try {
      const controller = createRef<TreeController>();
      const onExpandedIdsChange = jest.fn();
      const view = render(
        <Tree data={DATA} virtualized controllerRef={controller} expandedIds={[]} onExpandedIdsChange={onExpandedIdsChange} />
      );
      act(() => controller.current!.scrollTo('button', { align: 'start' }));
      expect(onExpandedIdsChange).toHaveBeenLastCalledWith(['src', 'components']);
      expect(scrollToIndex).not.toHaveBeenCalled();

      view.rerender(
        <Tree
          data={DATA}
          virtualized
          controllerRef={controller}
          expandedIds={['src', 'components']}
          onExpandedIdsChange={onExpandedIdsChange}
        />
      );
      expect(scrollToIndex).toHaveBeenCalledWith({ index: 2, animated: true, viewPosition: 0 });
    } finally {
      scrollToIndex.mockRestore();
      resetOptionalModuleCache();
    }
  });
});

describe('alignScrollOffset', () => {
  const base = { rowY: 900, rowHeight: 32, viewportHeight: 400 };

  it('aligns to start, center and end', () => {
    expect(alignScrollOffset('start', { ...base, rowTop: 500 })).toBe(900);
    expect(alignScrollOffset('center', { ...base, rowTop: 500 })).toBe(900 - 184);
    expect(alignScrollOffset('end', { ...base, rowTop: 500 })).toBe(900 - 368);
  });

  it('nearest scrolls only as far as needed', () => {
    expect(alignScrollOffset('nearest', { ...base, rowTop: 100 })).toBeNull();
    expect(alignScrollOffset('nearest', { ...base, rowTop: -40 })).toBe(900);
    expect(alignScrollOffset('nearest', { ...base, rowTop: 390 })).toBe(900 - 368);
  });

  it('never returns a negative offset', () => {
    expect(alignScrollOffset('center', { rowY: 10, rowHeight: 32, rowTop: 10, viewportHeight: 400 })).toBe(0);
  });
});

describe('Tree activeStyle="rail"', () => {
  const flat = (node: any) => StyleSheet.flatten(node.props.style) as Record<string, any>;

  it('marks the active row with a leading bar and leaves other rows alone', () => {
    const view = render(<Tree data={DATA} activeId="readme" activeStyle="rail" />);
    const bars = view.getAllByTestId('tree-row-rail', { includeHiddenElements: true });
    expect(bars).toHaveLength(1);
    // Logical edge: `start` flips with the layout direction.
    expect(flat(bars[0])).toMatchObject({ position: 'absolute', start: 0 });
    expect(flat(bars[0]).left).toBeUndefined();
  });

  it('draws no bar with the default fill', () => {
    const view = render(<Tree data={DATA} activeId="readme" />);
    expect(view.queryByTestId('tree-row-rail', { includeHiddenElements: true })).toBeNull();
  });
});
