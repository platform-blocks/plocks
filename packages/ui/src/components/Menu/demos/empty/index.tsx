import { Button, Menu } from '@plocks/ui';

export function Demo() {
  return (
    <Menu>
      <Button size="sm" variant="outline">
        Recent files
      </Button>
      <Menu.Dropdown>
        <Menu.Empty>No recent files</Menu.Empty>
      </Menu.Dropdown>
    </Menu>
  );
}
