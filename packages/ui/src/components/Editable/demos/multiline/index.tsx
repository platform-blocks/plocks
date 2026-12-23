import { Editable } from '@plocks/ui';

export function Demo() {
  return (
    <Editable
      multiline
      defaultValue={'Ship the release notes.\nThen update the changelog.'}
      placeholder="Add a description"
      accessibilityLabel="Description"
      w={320}
    >
      <Editable.Preview />
      <Editable.Input />
      <Editable.Control />
    </Editable>
  );
}
