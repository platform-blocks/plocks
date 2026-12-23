import { Block, Input, Text, useValidatedState } from '@plocks/ui';

export function Demo() {
  const [{ value, lastValidValue, valid }, setEmail] = useValidatedState(
    'ada@example.com',
    (text) => /^\S+@\S+\.\S+$/.test(text),
    true,
  );

  return (
    <Block>
      <Input
        label="Email"
        value={value}
        onChangeText={setEmail}
        error={valid ? undefined : 'Enter a valid email'}
      />
      <Text size="sm" c="muted">Last valid: {lastValidValue ?? '—'}</Text>
    </Block>
  );
}
