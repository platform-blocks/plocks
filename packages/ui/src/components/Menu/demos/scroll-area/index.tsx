import { Button, Menu } from '@plocks/ui';

const COUNTRIES = ['Argentina', 'Brazil', 'Canada', 'Denmark', 'Egypt', 'France', 'Germany', 'Hungary', 'India', 'Japan'];

export function Demo() {
  return (
    <Menu>
      <Button size="sm" variant="outline">
        Country
      </Button>
      <Menu.Dropdown scrollable={false}>
        <Menu.Label>Countries</Menu.Label>
        <Menu.ScrollArea mah={160} scrollFade>
          {COUNTRIES.map((country) => (
            <Menu.Item key={country}>{country}</Menu.Item>
          ))}
        </Menu.ScrollArea>
        <Menu.Divider />
        <Menu.Item>Add a country…</Menu.Item>
      </Menu.Dropdown>
    </Menu>
  );
}
