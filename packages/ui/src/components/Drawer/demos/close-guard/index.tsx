import { useState } from 'react';

import { Button, Drawer, Input, useDialogCloseGuard } from '@plocks/ui';

function ProfileForm() {
  const [name, setName] = useState('');
  const [confirming, setConfirming] = useState(false);

  // The first attempt to leave with edits is refused; the second goes through.
  useDialogCloseGuard(() => {
    if (!name || confirming) return true;
    setConfirming(true);
    return false;
  });

  return (
    <Input
      label="Display name"
      value={name}
      onChangeText={setName}
      description={confirming ? 'Unsaved changes. Close again to discard them.' : undefined}
    />
  );
}

export function Demo() {
  const [opened, setOpened] = useState(false);

  return (
    <>
      <Button onPress={() => setOpened(true)}>Edit profile</Button>
      <Drawer opened={opened} title="Edit profile" onClose={() => setOpened(false)}>
        <ProfileForm />
      </Drawer>
    </>
  );
}
