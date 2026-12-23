import { Button, useToggle } from '@plocks/ui';

export function Demo() {
  const [on, toggle] = useToggle();

  return (
    <Button variant={on ? 'filled' : 'outline'} onPress={() => toggle()}>
      {on ? 'On' : 'Off'}
    </Button>
  );
}
