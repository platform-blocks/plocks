import { Button, useCountdown } from '@plocks/ui';

export function Demo() {
  const { seconds, running, start } = useCountdown({ countStart: 10_000 });

  return (
    <Button variant="outline" disabled={running} onPress={start}>
      {running ? `Resend code in ${seconds}s` : 'Resend code'}
    </Button>
  );
}
