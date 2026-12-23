import type { DownloadContent, DownloadData } from './types';

const DEFAULT_TEXT_TYPE = 'text/plain';
const DEFAULT_BINARY_TYPE = 'application/octet-stream';
const DEFAULT_FILE_NAME = 'download';

/** Resolves `data` to its content, calling it first when it is a function. */
export async function resolveDownloadData(data: DownloadData): Promise<DownloadContent> {
  const content = typeof data === 'function' ? await data() : data;
  if (typeof content !== 'string' && !isBlobLike(content)) {
    throw new Error('DownloadTrigger: `data` must be a string, a Blob / File, or a function returning one.');
  }
  return content;
}

/** Structural check: a Blob from another realm (or a polyfill) is still a Blob. */
function isBlobLike(value: unknown): value is Blob {
  return (
    value != null &&
    typeof value === 'object' &&
    typeof (value as Blob).size === 'number' &&
    typeof (value as Blob).type === 'string'
  );
}

/** The MIME type to save `content` as: the explicit one, else by kind of content. */
export function resolveMimeType(content: DownloadContent, mimeType?: string): string {
  if (mimeType) return mimeType;
  if (typeof content === 'string') return DEFAULT_TEXT_TYPE;
  return content.type || DEFAULT_BINARY_TYPE;
}

/**
 * A file name that is safe as a single path segment: no directory separators,
 * no control or reserved characters, never empty.
 */
export function sanitizeFileName(fileName: string): string {
  const cleaned = String(fileName ?? '')
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001f\u007f<>:"/\\|?*]+/g, '_')
    .replace(/^\.+/, '')
    .trim();
  return cleaned || DEFAULT_FILE_NAME;
}

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/** Bytes → base64. Written out because `btoa` is not available on every native runtime. */
export function bytesToBase64(bytes: Uint8Array): string {
  let output = '';
  for (let index = 0; index < bytes.length; index += 3) {
    const a = bytes[index];
    const b = index + 1 < bytes.length ? bytes[index + 1] : 0;
    const c = index + 2 < bytes.length ? bytes[index + 2] : 0;
    output += ALPHABET[a >> 2];
    output += ALPHABET[((a & 3) << 4) | (b >> 4)];
    output += index + 1 < bytes.length ? ALPHABET[((b & 15) << 2) | (c >> 6)] : '=';
    output += index + 2 < bytes.length ? ALPHABET[c & 63] : '=';
  }
  return output;
}

/** Base64 → bytes. Ignores padding and whitespace. */
export function base64ToBytes(base64: string): Uint8Array {
  const clean = base64.replace(/[^A-Za-z0-9+/]/g, '');
  const bytes = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let offset = 0;
  for (let index = 0; index < clean.length; index += 4) {
    const a = ALPHABET.indexOf(clean[index]);
    const b = ALPHABET.indexOf(clean[index + 1] ?? 'A');
    const c = clean[index + 2] === undefined ? -1 : ALPHABET.indexOf(clean[index + 2]);
    const d = clean[index + 3] === undefined ? -1 : ALPHABET.indexOf(clean[index + 3]);
    bytes[offset++] = (a << 2) | (b >> 4);
    if (c >= 0) bytes[offset++] = ((b & 15) << 4) | (c >> 2);
    if (d >= 0) bytes[offset++] = ((c & 3) << 6) | d;
  }
  return bytes.subarray(0, offset);
}

/**
 * A Blob's bytes as base64. React Native's Blob has no `arrayBuffer()` on every
 * version, so `FileReader` is tried first; `arrayBuffer()` is the fallback.
 */
export async function blobToBase64(blob: Blob): Promise<string> {
  if (typeof FileReader !== 'undefined') {
    return new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(reader.error ?? new Error('DownloadTrigger: could not read the binary data.'));
      reader.onload = () => {
        const result = typeof reader.result === 'string' ? reader.result : '';
        // A data URL: `data:<type>;base64,<payload>`.
        resolve(result.slice(result.indexOf(',') + 1));
      };
      reader.readAsDataURL(blob);
    });
  }
  if (typeof blob.arrayBuffer === 'function') {
    return bytesToBase64(new Uint8Array(await blob.arrayBuffer()));
  }
  throw new Error('DownloadTrigger: binary data cannot be read on this platform; pass a string instead.');
}
