# DownloadTrigger

DownloadTrigger saves client-side content as a file from any trigger element, downloading on web and opening the share sheet on native.

## Metadata

- Import: `import { DownloadTrigger } from '@plocks/ui';`
- Since: 0.5.0
- Tags: download, export, file, save, share
- Docs: https://plocks.dev/components/DownloadTrigger
- Source: https://github.com/platform-blocks/plocks/tree/main/packages/ui/src/components/DownloadTrigger

## Props

- `onDownload`: (result: DownloadFileResult) => void — Called after the file was handed to the browser (web) or the share sheet closed (native).
- `onError`: (error: Error) => void — Called when the download fails: the `data` function threw, or on native `expo-file-system` / `expo-sharing` are not installed.
- `children` (required): (api: DownloadTriggerApi) => ReactNode — Render function: call `download` from any element's press handler.
- `data` (required): DownloadData — The content to save, or a function returning it.
- `fileName` (required): string — File name including its extension, e.g. `"report.csv"`.
- `mimeType`: string — MIME type of the file. Defaults to `'text/plain'` for strings and to the blob's own type (else `'application/octet-stream'`) for binary data.

## Types

```ts
export interface DownloadFileResult {
  /** The name the file was saved or shared under. */
  fileName: string;
  /** The MIME type that was used. */
  mimeType: string;
  /** Native only: where the file was written in the cache directory before sharing. */
  uri?: string;
}

export interface DownloadTriggerApi {
  /**
   * Starts the download. Never rejects: a failure is reported through `error`
   * and `onError`. Calling it again while one is running returns the same promise.
   */
  download: () => Promise<void>;
  /** `true` from the call until the file is handed to the browser or the share sheet closes. */
  loading: boolean;
  /** The last failure, cleared when the next download starts. */
  error: Error | null;
}
```

## Examples

### Basics

The render function receives `download`, so any pressable element can save the file. Web downloads it; iOS and Android open the share sheet.

```tsx
import { Button, DownloadTrigger } from '@plocks/ui';

export function Demo() {
  return (
    <DownloadTrigger data="Hello from plocks." fileName="hello.txt">
      {({ download }) => <Button onPress={download}>Download hello.txt</Button>}
    </DownloadTrigger>
  );
}
```

### Generated on demand

Pass a function as `data` to build the file only when the download starts. It may be async, and `loading` covers the wait.

```tsx
import { Button, DownloadTrigger } from '@plocks/ui';

const ROWS = [
  ['Region', 'Orders'],
  ['North', '128'],
  ['South', '94'],
];

const buildCsv = async () => {
  await new Promise((resolve) => setTimeout(resolve, 800));
  return ROWS.map((row) => row.join(',')).join('\n');
};

export function Demo() {
  return (
    <DownloadTrigger data={buildCsv} fileName="orders.csv" mimeType="text/csv">
      {({ download, loading }) => (
        <Button variant="outline" loading={loading} onPress={download}>
          Export CSV
        </Button>
      )}
    </DownloadTrigger>
  );
}
```

### Error state

A failed export never throws from `download`: it lands in `error` and `onError`, and is cleared by the next attempt.

```tsx
import { Button, DownloadTrigger, Flex, Text } from '@plocks/ui';

const failingExport = async (): Promise<string> => {
  throw new Error('The report is not ready yet.');
};

export function Demo() {
  return (
    <DownloadTrigger data={failingExport} fileName="report.json" mimeType="application/json">
      {({ download, loading, error }) => (
        <Flex direction="column" align="flex-start" gap="xs">
          <Button variant="outline" loading={loading} onPress={download}>
            Download report
          </Button>
          {error ? <Text size="sm" c="error">{error.message}</Text> : null}
        </Flex>
      )}
    </DownloadTrigger>
  );
}
```
