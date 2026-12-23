import { useRef } from 'react';
import { Block, Button, Tree } from '@plocks/ui';
import type { TreeController, TreeNode } from '@plocks/ui';

const DATA: TreeNode[] = Array.from({ length: 12 }, (_, section) => ({
  id: `section-${section + 1}`,
  label: `Section ${section + 1}`,
  children: Array.from({ length: 8 }, (_, page) => ({
    id: `page-${section + 1}-${page + 1}`,
    label: `Page ${section + 1}.${page + 1}`,
  })),
}));

export function Demo() {
  const tree = useRef<TreeController>(null);

  return (
    <Block fullWidth gap="sm">
      <Button size="sm" variant="outline" onPress={() => tree.current?.scrollTo('page-9-4', { align: 'center' })}>
        Go to Page 9.4
      </Button>
      <Tree data={DATA} virtualized h={240} controllerRef={tree} />
    </Block>
  );
}
