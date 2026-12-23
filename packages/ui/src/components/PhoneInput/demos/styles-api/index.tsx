import { PhoneInput } from '@plocks/ui';

export function Demo() {
  return (
    <PhoneInput
      label="Mission control"
      description="Reachable during the launch window"
      styles={{
        label: { textTransform: 'uppercase', letterSpacing: 1 },
        frame: { borderWidth: 2, borderRadius: 0 },
        input: { fontWeight: '600' },
        dialCode: { letterSpacing: 1 },
      }}
    />
  );
}
