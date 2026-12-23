import { Editable } from '@plocks/ui';

export function Demo() {
  return (
    <Editable defaultValue="Quarterly report" activationMode="none" submitOnBlur={false} w={280}>
      <Editable.Preview />
      <Editable.Input />
      <Editable.Control />
    </Editable>
  );
}
