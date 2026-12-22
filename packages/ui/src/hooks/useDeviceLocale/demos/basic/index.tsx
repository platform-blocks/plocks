import { useDeviceLocale, Text } from '@plocks/ui';

export function Demo() {
  return <Text>{useDeviceLocale() ?? 'Detecting locale'}</Text>;
}
