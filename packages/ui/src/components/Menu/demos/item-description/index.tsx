import { Button, Menu } from '@plocks/ui';

export function Demo() {
  return (
    <Menu w={260}>
      <Button size="sm" variant="outline">
        Share
      </Button>
      <Menu.Dropdown>
        <Menu.Item description="Anyone with the link can view">Public</Menu.Item>
        <Menu.Item description="Only people in your workspace">Workspace</Menu.Item>
        <Menu.Item description="Only you">Private</Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}
