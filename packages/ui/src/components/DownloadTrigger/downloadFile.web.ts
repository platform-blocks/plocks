import { hasDOM } from '../../core/platform/flags';
import { resolveDownloadData, resolveMimeType, sanitizeFileName } from './content';
import type { DownloadFileOptions, DownloadFileResult } from './types';

/**
 * How long the object URL outlives the click. Some browsers (Safari) start
 * reading it after the click handler returns, so it cannot be revoked at once.
 */
const REVOKE_DELAY_MS = 1000;

/**
 * Save content as a file with no server round trip (web): the content becomes
 * a Blob behind a temporary object URL, an `<a download>` pointing at it is
 * clicked, and the URL is revoked afterwards.
 *
 * Rejects when there is no DOM (static rendering) or `data` throws.
 */
export async function downloadFile(options: DownloadFileOptions): Promise<DownloadFileResult> {
  if (!hasDOM) {
    throw new Error('downloadFile: no document is available (called during static rendering?).');
  }

  const content = await resolveDownloadData(options.data);
  const mimeType = resolveMimeType(content, options.mimeType);
  const fileName = sanitizeFileName(options.fileName);

  const blob =
    typeof content === 'string'
      ? new Blob([content], { type: mimeType })
      : content.type === mimeType
        ? content
        : content.slice(0, content.size, mimeType);

  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.rel = 'noopener';
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  try {
    anchor.click();
  } finally {
    document.body.removeChild(anchor);
    setTimeout(() => URL.revokeObjectURL(url), REVOKE_DELAY_MS);
  }

  return { fileName, mimeType };
}
