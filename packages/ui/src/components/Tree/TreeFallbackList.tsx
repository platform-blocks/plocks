import React, { forwardRef, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FlatList, View } from 'react-native';
import { isWeb } from '../../core/platform/flags';
import type { TreeRow } from './types';

interface Props {
  rows: TreeRow[];
  rowHeight: number;
  renderRow: (row: TreeRow) => React.ReactElement;
  onWindowChange: () => void;
  focusedId: string | null;
  onFocusedMount: (id: string | null) => void;
  /** Native: a `scrollToIndex` beyond the measured rows; the tree seeks and retries. */
  onScrollToIndexFailed?: (info: { index: number; averageItemLength: number; highestMeasuredFrameIndex: number }) => void;
}

const rowKey = (row: TreeRow) => row.node.id;

// Web keyboard navigation can jump to any index before FlatList has measured
// it. Estimate unseen rows, then correct offsets as actual row heights arrive.
// Invalidate only the suffix after a measurement or start fresh on reordering.
function indexRowHeights(rows: TreeRow[], estimate: number, heights: WeakMap<TreeRow['node'], number>) {
  const offsets = [0];
  const lengths = rows.map(row => heights.get(row.node) ?? estimate);
  return {
    layout(_: unknown, index: number) {
      for (let i = offsets.length - 1; i < index; i++) offsets.push(offsets[i] + lengths[i]);
      return { index, length: lengths[index], offset: offsets[index] };
    },
    measure(index: number, height: number) {
      if (height <= 0 || lengths[index] === height) return false;
      lengths[index] = height;
      heights.set(rows[index].node, height);
      offsets.length = Math.min(offsets.length, index + 1);
      return true;
    },
  };
}

export const TreeFallbackList = forwardRef<FlatList<TreeRow>, Props>(function TreeFallbackList(
  { rows, rowHeight, renderRow, onWindowChange, focusedId, onFocusedMount, onScrollToIndexFailed }, ref
) {
  const [heights] = useState(() => new WeakMap<TreeRow['node'], number>());
  const measurements = useMemo(() => isWeb ? indexRowHeights(rows, rowHeight, heights) : null, [rows, rowHeight, heights]);
  const [revision, setRevision] = useState(0);
  const frame = useRef<number | null>(null);
  useEffect(() => () => {
    if (frame.current !== null) cancelAnimationFrame(frame.current);
    frame.current = null;
  }, []);
  const focusedRef = useCallback((element: View | null) => {
    onFocusedMount(element ? focusedId : null);
  }, [focusedId, onFocusedMount]);
  const renderItem = useCallback(({ item, index }: { item: TreeRow; index: number }) => {
    const row = renderRow(item);
    if (!measurements) return row;
    return (
      <View ref={item.node.id === focusedId ? focusedRef : undefined} onLayout={event => {
        if (measurements.measure(index, event.nativeEvent.layout.height) && frame.current === null) {
          frame.current = requestAnimationFrame(() => {
            frame.current = null;
            setRevision(value => value + 1);
          });
        }
      }}>{row}</View>
    );
  }, [focusedId, focusedRef, measurements, renderRow]);

  // Smaller native batches limit mount work during a fling. The larger
  // buffer lets the list prepare those rows before they enter the viewport.
  return (
    <FlatList
      ref={ref}
      data={rows}
      renderItem={renderItem}
      keyExtractor={rowKey}
      extraData={revision}
      getItemLayout={measurements?.layout}
      windowSize={isWeb ? 7 : 13}
      maxToRenderPerBatch={isWeb ? undefined : 5}
      updateCellsBatchingPeriod={16}
      onContentSizeChange={isWeb ? onWindowChange : undefined}
      onViewableItemsChanged={isWeb ? onWindowChange : undefined}
      onScrollToIndexFailed={onScrollToIndexFailed}
      showsVerticalScrollIndicator={isWeb}
    />
  );
});
