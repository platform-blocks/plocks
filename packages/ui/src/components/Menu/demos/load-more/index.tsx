import { useState } from 'react';

import { Button, Menu } from '@plocks/ui';

export function Demo() {
  const [count, setCount] = useState(8);
  const [loading, setLoading] = useState(false);

  const loadMore = () => {
    setLoading(true);
    setTimeout(() => {
      setCount((current) => current + 8);
      setLoading(false);
    }, 800);
  };

  return (
    <Menu mah={240}>
      <Button size="sm" variant="outline">
        Assign to
      </Button>
      <Menu.Dropdown>
        {Array.from({ length: count }, (_, index) => (
          <Menu.Item key={index} closeMenuOnClick={false}>Member {index + 1}</Menu.Item>
        ))}
        {count < 40 && <Menu.LoadMore loading={loading} onLoadMore={loadMore} />}
      </Menu.Dropdown>
    </Menu>
  );
}
