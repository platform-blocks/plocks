import { useState } from 'react';

import { Button, Dialog, Input, Text } from '@plocks/ui';

export function Demo() {
  const [opened, setOpened] = useState(false);
  const [draft, setDraft] = useState('');
  const [confirming, setConfirming] = useState(false);

  const discard = () => {
    setDraft('');
    setConfirming(false);
    setOpened(false);
  };

  // Refuse the close while there is unsaved text, and ask instead.
  const guard = () => {
    if (!draft) return true;
    setConfirming(true);
    return false;
  };

  return (
    <>
      <Button onPress={() => setOpened(true)}>Write a note</Button>
      <Dialog opened={opened} title="New note" onBeforeClose={guard} onClose={discard}>
        <Input label="Note" value={draft} onChangeText={setDraft} />
        <Dialog.Footer>
          {confirming ? (
            <>
              <Text>Discard this note?</Text>
              <Button variant="secondary" onPress={() => setConfirming(false)}>Keep editing</Button>
              <Button color="error" onPress={discard}>Discard</Button>
            </>
          ) : (
            <Button onPress={discard}>Save</Button>
          )}
        </Dialog.Footer>
      </Dialog>
    </>
  );
}
