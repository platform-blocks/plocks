import { Block, Input, Text, useSetState } from '@plocks/ui';

export function Demo() {
  const [profile, setProfile] = useSetState({ name: 'Ada', city: 'London' });

  return (
    <Block>
      <Input label="Name" value={profile.name} onChangeText={(name) => setProfile({ name })} />
      <Input label="City" value={profile.city} onChangeText={(city) => setProfile({ city })} />
      <Text size="sm" c="muted">{JSON.stringify(profile)}</Text>
    </Block>
  );
}
