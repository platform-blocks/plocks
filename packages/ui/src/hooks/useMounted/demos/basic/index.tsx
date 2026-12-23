import { Skeleton, Text, useMounted } from '@plocks/ui';

export function Demo() {
  const mounted = useMounted();

  return mounted ? (
    <Text ff="monospace">{new Date().toLocaleTimeString()}</Text>
  ) : (
    <Skeleton w={96} h={20} />
  );
}
