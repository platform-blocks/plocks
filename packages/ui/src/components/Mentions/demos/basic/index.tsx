import { Mentions } from '@plocks/ui';

export function Demo() {
  return (
    <Mentions
      label="Message"
      suggestions={{
        '@': [
          { id: '42', display: 'Alex Chen' },
          { id: '51', display: 'Alex Rivera' },
        ],
      }}
      placeholder="Mention a teammate"
    />
  );
}
