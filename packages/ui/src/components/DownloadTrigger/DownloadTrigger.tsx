import React, { useCallback, useEffect, useRef, useState } from 'react';

import { downloadFile } from './downloadFile';
import type { DownloadTriggerApi, DownloadTriggerProps } from './types';

/**
 * Saves a client-side file — text, a Blob, or content generated on demand —
 * with no server round trip. It renders nothing itself: `children` is a
 * function that receives `download`, so any element can be the trigger.
 *
 * Web downloads through a temporary object URL. iOS and Android write the file
 * to the cache directory and open the share sheet, which needs the optional
 * `expo-file-system` and `expo-sharing` packages; without them `onError` gets
 * an Error that says so.
 *
 * @example
 * <DownloadTrigger data={csv} fileName="report.csv" mimeType="text/csv">
 *   {({ download, loading }) => <Button onPress={download} loading={loading}>Export</Button>}
 * </DownloadTrigger>
 */
export function DownloadTrigger(props: DownloadTriggerProps) {
  const { children } = props;

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  // `download` keeps one identity for the component's lifetime and reads the
  // props current at the time it is called.
  const propsRef = useRef(props);
  propsRef.current = props;

  const mountedRef = useRef(true);
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const pendingRef = useRef<Promise<void> | null>(null);

  const download = useCallback((): Promise<void> => {
    // A second press while one download is running joins it.
    if (pendingRef.current) return pendingRef.current;

    const run = (async () => {
      const { data, fileName, mimeType } = propsRef.current;
      setLoading(true);
      setError(null);
      try {
        const result = await downloadFile({ data, fileName, mimeType });
        propsRef.current.onDownload?.(result);
      } catch (thrown) {
        const failure = thrown instanceof Error ? thrown : new Error(String(thrown));
        if (mountedRef.current) setError(failure);
        propsRef.current.onError?.(failure);
      } finally {
        pendingRef.current = null;
        if (mountedRef.current) setLoading(false);
      }
    })();

    pendingRef.current = run;
    return run;
  }, []);

  const api: DownloadTriggerApi = { download, loading, error };
  return <>{children(api)}</>;
}

DownloadTrigger.displayName = 'DownloadTrigger';
