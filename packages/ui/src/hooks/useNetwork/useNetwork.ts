import { useSyncExternalStore } from 'react';

import { hasDOM, isWeb } from '../../core/platform/flags';
import { defaultExportOf, resolveOptionalModule } from '../../utils/optionalModule';

export interface NetworkStatus {
  /** `false` when the platform reports there is no connection. */
  online: boolean;
  /**
   * The connection type, when the platform reports one. Web: the Network
   * Information API's `effectiveType` (`'slow-2g'`, `'2g'`, `'3g'`, `'4g'`;
   * Chromium only). Native: NetInfo's `type` (`'wifi'`, `'cellular'`,
   * `'ethernet'`, `'none'`, ...).
   */
  type?: string;
}

/** The parts of `@react-native-community/netinfo` this hook uses. */
interface NetInfoState {
  type?: string;
  isConnected?: boolean | null;
  isInternetReachable?: boolean | null;
}
interface NetInfoModule {
  addEventListener: (listener: (state: NetInfoState) => void) => () => void;
}

/** The Network Information API (not in TypeScript's DOM lib). */
interface NetworkInformationLike {
  effectiveType?: string;
  addEventListener?: (type: 'change', listener: () => void) => void;
  removeEventListener?: (type: 'change', listener: () => void) => void;
}

const ONLINE: NetworkStatus = Object.freeze({ online: true });

const getNetInfo = (): NetInfoModule | null =>
  resolveOptionalModule<NetInfoModule>('@react-native-community/netinfo', {
    // The try/catch must wrap the require lexically for Metro to treat it as optional.
    loader: () => { try { return require('@react-native-community/netinfo'); } catch { return null; } },
    accessor: (mod) => {
      const netInfo = defaultExportOf<NetInfoModule>(mod);
      return typeof netInfo?.addEventListener === 'function' ? netInfo : null;
    },
  });

const getConnection = (): NetworkInformationLike | undefined =>
  (navigator as Navigator & { connection?: NetworkInformationLike }).connection;

function readWeb(): NetworkStatus {
  if (!hasDOM || typeof navigator === 'undefined') return ONLINE;
  const type = getConnection()?.effectiveType;
  return { online: navigator.onLine !== false, ...(type ? { type } : null) };
}

let snapshot: NetworkStatus = ONLINE;
let detach: (() => void) | null = null;
const listeners = new Set<() => void>();

/** Stores `next` unless it equals the snapshot; returns whether it changed. */
function commit(next: NetworkStatus): boolean {
  if (snapshot.online === next.online && snapshot.type === next.type) return false;
  snapshot = next;
  return true;
}

function publish(next: NetworkStatus) {
  if (commit(next)) listeners.forEach((listener) => listener());
}

function attach(): () => void {
  if (isWeb) {
    if (!hasDOM) return () => {};
    const update = () => publish(readWeb());
    const connection = getConnection();
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    connection?.addEventListener?.('change', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
      connection?.removeEventListener?.('change', update);
    };
  }

  const netInfo = getNetInfo();
  if (!netInfo) return () => {};
  // NetInfo calls the listener with the current state right after subscribing.
  return netInfo.addEventListener((state) => {
    publish({
      online: state.isConnected !== false && state.isInternetReachable !== false,
      ...(state.type ? { type: state.type } : null),
    });
  });
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  if (!detach) detach = attach();
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && detach) {
      detach();
      detach = null;
    }
  };
}

function getSnapshot(): NetworkStatus {
  // The browser can be read synchronously, so the first render is already right.
  if (isWeb) commit(readWeb());
  return snapshot;
}

const getServerSnapshot = (): NetworkStatus => ONLINE;

/**
 * The device's connection status, shared by every component that reads it.
 *
 * - **Web:** `navigator.onLine` plus the `online` / `offline` events; `type`
 *   is `navigator.connection.effectiveType` where the browser has it.
 * - **iOS / Android:** uses `@react-native-community/netinfo` **when the app
 *   has it installed** (it is an optional peer, not a dependency of this
 *   library). `online` is `false` when NetInfo reports no connection or an
 *   unreachable internet. **Without NetInfo the hook cannot detect anything
 *   and always returns `{ online: true }`.**
 *
 * Server renders return `{ online: true }`. The returned object keeps its
 * identity until the status changes.
 *
 * @example
 * const { online } = useNetwork();
 * return online ? <Feed /> : <OfflineBanner />;
 */
export function useNetwork(): NetworkStatus {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
