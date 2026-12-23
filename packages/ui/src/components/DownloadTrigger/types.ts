import type { ReactNode } from 'react';

/** File content: text, or binary as a `Blob` (a `File` is a `Blob`). */
export type DownloadContent = string | Blob;

/**
 * What to save: the content itself, or a function that produces it when the
 * download starts (sync or async), so expensive exports are only built on demand.
 */
export type DownloadData = string | Blob | File | (() => DownloadContent | Promise<DownloadContent>);

export interface DownloadFileOptions {
  /** The content to save, or a function returning it. */
  data: DownloadData;
  /** File name including its extension, e.g. `"report.csv"`. */
  fileName: string;
  /**
   * MIME type of the file. Defaults to `'text/plain'` for strings and to the
   * blob's own type (else `'application/octet-stream'`) for binary data.
   */
  mimeType?: string;
}

export interface DownloadFileResult {
  /** The name the file was saved or shared under. */
  fileName: string;
  /** The MIME type that was used. */
  mimeType: string;
  /** Native only: where the file was written in the cache directory before sharing. */
  uri?: string;
}

/** What the `children` render function receives. */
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

export interface DownloadTriggerProps extends DownloadFileOptions {
  /** Called after the file was handed to the browser (web) or the share sheet closed (native). */
  onDownload?: (result: DownloadFileResult) => void;
  /**
   * Called when the download fails: the `data` function threw, or on native
   * `expo-file-system` / `expo-sharing` are not installed.
   */
  onError?: (error: Error) => void;
  /** Render function: call `download` from any element's press handler. */
  children: (api: DownloadTriggerApi) => ReactNode;
}
