import { useEffect, useState } from 'react';

/**
 * Returns `false` on the first render and `true` once the component has
 * mounted. The server render and the first client render agree (`false`), so
 * it is the safe way to gate output that depends on the device, the clock or
 * storage without a hydration mismatch.
 *
 * @example
 * const mounted = useMounted();
 * return mounted ? <Text>{new Date().toLocaleTimeString()}</Text> : <Skeleton w={80} h={16} />;
 */
export function useMounted(): boolean {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return mounted;
}
