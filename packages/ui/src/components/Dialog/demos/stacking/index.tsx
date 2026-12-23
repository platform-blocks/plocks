import { Button, DialogProvider, DialogRenderer, Text, useDialog } from '@plocks/ui';

function OpenButton({ level }: { level: number }) {
  const { openDialog } = useDialog();

  return (
    <Button
      onPress={() => openDialog({
        variant: 'modal',
        title: `Dialog ${level}`,
        content: (
          <>
            <Text mb="sm">Dialogs underneath step back instead of disappearing.</Text>
            <OpenButton level={level + 1} />
          </>
        ),
      })}
    >
      {level === 1 ? 'Open dialog' : 'Open another'}
    </Button>
  );
}

export function Demo() {
  return (
    <DialogProvider withStackTransform maxStackDepth={3}>
      <OpenButton level={1} />
      <DialogRenderer />
    </DialogProvider>
  );
}
