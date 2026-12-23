import { Block, Checkbox, Divider, useSelection } from '@plocks/ui';

const FILES = ['report.pdf', 'photo.png', 'notes.txt'];

export function Demo() {
  const [selection, { toggle, isAllSelected, isSomeSelected, setSelection, resetSelection }] =
    useSelection({ data: FILES, defaultSelection: ['photo.png'] });
  const all = isAllSelected();

  return (
    <Block gap="sm">
      <Checkbox
        label={`${selection.length} selected`}
        checked={all}
        indeterminate={!all && isSomeSelected()}
        onChange={() => (all ? resetSelection() : setSelection(FILES))}
      />
      <Divider />
      {FILES.map((file) => (
        <Checkbox key={file} label={file} checked={selection.includes(file)} onChange={() => toggle(file)} />
      ))}
    </Block>
  );
}
