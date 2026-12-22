import React, { useMemo } from 'react';
import { CopyButton, Text, Tree, type TreeNode, type TreeProps } from '@plocks/ui';

export type JsonValue =
  null | string | number | boolean | readonly JsonValue[] | { readonly [key: string]: JsonValue };
export interface JsonViewerProps extends Pick<
  TreeProps,
  'style' | 'testID' | 'virtualized' | 'h' | 'expandAll'
> {
  value: JsonValue;
  rootLabel?: string;
  defaultExpandedDepth?: number;
  withCopy?: boolean;
}

function jsonNode(
  value: JsonValue,
  key: string,
  path: string,
  depth: number,
  expanded: number,
): TreeNode<JsonValue> {
  const branch = value !== null && typeof value === 'object';
  const entries = branch ? Object.entries(value) : [];
  const summary = branch
    ? (Array.isArray(value) ? 'Array' : 'Object') + ' (' + entries.length + ')'
    : JSON.stringify(value);
  return {
    id: path,
    label: key + ': ' + summary,
    data: value,
    startOpen: depth < expanded,
    children: entries.map(([childKey, child]) =>
      jsonNode(
        child,
        childKey,
        path + '/' + childKey.replace(/~/g, '~0').replace(/\//g, '~1'),
        depth + 1,
        expanded,
      ),
    ),
  };
}

/** Inspect JSON with tree keyboard navigation and copy any value as serialized JSON. */
export function JsonViewer({
  value,
  rootLabel = 'root',
  defaultExpandedDepth = 1,
  withCopy = true,
  ...props
}: JsonViewerProps) {
  const data = useMemo(
    () => [jsonNode(value, rootLabel, '$', 0, defaultExpandedDepth)],
    [value, rootLabel, defaultExpandedDepth],
  );
  return (
    <Tree
      {...props}
      data={data}
      showGuides
      expandOnClick
      renderLabel={(node) => (
        <Text
          ff="monospace"
          c={typeof node.data === 'string' ? 'teal' : typeof node.data === 'number' ? 'blue' : undefined}
        >
          {node.label}
        </Text>
      )}
      renderEndSection={
        withCopy
          ? (node) => (
              <CopyButton
                mode="icon"
                size="xs"
                label={'Copy ' + node.label}
                value={JSON.stringify(node.data, null, 2)}
              />
            )
          : undefined
      }
    />
  );
}
