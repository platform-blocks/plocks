import { TextArea } from '@plocks/ui';

export function Demo() {
  return (
    <TextArea
      label="Flight log"
      placeholder="Describe the mission"
      maxLength={120}
      showCharCounter
      styles={{
        label: { textTransform: 'uppercase', letterSpacing: 1 },
        frame: { borderWidth: 2, borderStyle: 'dashed' },
        counter: { fontStyle: 'italic' },
      }}
    />
  );
}
