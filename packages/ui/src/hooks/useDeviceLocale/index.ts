import { useSyncExternalStore } from 'react';
import { localeStore } from '../useDeviceInfo/stores';

const read = () => localeStore.getSnapshot().full;
const serverSnapshot = () => null;

/** The preferred device language tag, or null while rendering on the server. */
export function useDeviceLocale(): string | null {
  return useSyncExternalStore(localeStore.subscribe, read, serverSnapshot);
}
