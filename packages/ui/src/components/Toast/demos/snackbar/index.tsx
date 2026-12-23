import { Button, ToastProvider, useToast } from '@plocks/ui';

function Trigger() {
  const toast = useToast();

  return (
    <Button
      onPress={() =>
        toast.show({
          message: 'Conversation archived',
          action: { label: 'Undo', onPress: () => toast.show({ message: 'Restored' }) },
        })
      }
    >
      Archive
    </Button>
  );
}

export function Demo() {
  return (
    <ToastProvider presentation="snackbar">
      <Trigger />
    </ToastProvider>
  );
}
