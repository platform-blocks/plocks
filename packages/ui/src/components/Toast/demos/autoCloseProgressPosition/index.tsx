import { Button, useToast } from '@plocks/ui';

export function Demo() {
  const toast = useToast();

  return (
    <Button
      onPress={() =>
        toast.info({
          title: 'Sync complete',
          autoHide: 6000,
          withAutoCloseProgress: true,
          autoCloseProgressPosition: 'top',
        })
      }
    >
      Show toast with progress on top
    </Button>
  );
}
