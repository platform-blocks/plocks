import { warnOnce } from '../../core/utils/logger';
import { resolveOptionalModule } from '../../utils/optionalModule';
import { base64ToBytes, blobToBase64, resolveDownloadData, resolveMimeType, sanitizeFileName } from './content';
import type { DownloadFileOptions, DownloadFileResult } from './types';

/** The slice of an `expo-file-system` `File` (SDK 54+) this module drives. */
interface ExpoFileLike {
  readonly uri: string;
  exists?: boolean;
  delete?: () => void;
  create?: (options?: { overwrite?: boolean; intermediates?: boolean }) => void;
  write: (content: string | Uint8Array) => void;
}

/** The parts of `expo-file-system` (an optional dependency) used here: the `File` API, or the older function API. */
interface ExpoFileSystemModule {
  File?: new (...parts: unknown[]) => ExpoFileLike;
  Paths?: { cache?: unknown };
  cacheDirectory?: string | null;
  writeAsStringAsync?: (uri: string, content: string, options?: { encoding?: 'utf8' | 'base64' }) => Promise<void>;
}

/** The parts of `expo-sharing` (an optional dependency) used here. */
interface ExpoSharingModule {
  isAvailableAsync?: () => Promise<boolean>;
  shareAsync: (uri: string, options?: { mimeType?: string; dialogTitle?: string }) => Promise<unknown>;
}

const MISSING_MODULES_MESSAGE =
  'DownloadTrigger: saving files on iOS and Android needs the optional packages `expo-file-system` and `expo-sharing`. Install them with `npx expo install expo-file-system expo-sharing`.';

// Each require sits lexically inside its own try/catch so Metro treats the
// package as optional (see utils/optionalModule). This file is the native
// implementation only: `downloadFile.web.ts` replaces it in web bundles, which
// therefore never reference either package.
const loadFileSystem = () =>
  resolveOptionalModule<ExpoFileSystemModule>('expo-file-system', {
    loader: () => { try { return require('expo-file-system'); } catch { return null; } },
  });

const loadSharing = () =>
  resolveOptionalModule<ExpoSharingModule>('expo-sharing', {
    loader: () => { try { return require('expo-sharing'); } catch { return null; } },
  });

const hasFileApi = (
  fs: ExpoFileSystemModule
): fs is ExpoFileSystemModule & { File: NonNullable<ExpoFileSystemModule['File']>; Paths: { cache: unknown } } =>
  typeof fs.File === 'function' && fs.Paths?.cache != null;

const hasLegacyApi = (
  fs: ExpoFileSystemModule
): fs is ExpoFileSystemModule & {
  cacheDirectory: string;
  writeAsStringAsync: NonNullable<ExpoFileSystemModule['writeAsStringAsync']>;
} => typeof fs.writeAsStringAsync === 'function' && typeof fs.cacheDirectory === 'string';

/**
 * Save content as a file with no server round trip (iOS / Android). Native has
 * no downloads folder an app can write to, so the content is written to the
 * cache directory and handed to the system share sheet, where the user picks
 * "Save to Files", another app, AirDrop…
 *
 * Needs the optional `expo-file-system` and `expo-sharing` packages; rejects
 * with an Error naming them when either is missing. Resolves when the share
 * sheet closes (a dismissed sheet is not an error).
 */
export async function downloadFile(options: DownloadFileOptions): Promise<DownloadFileResult> {
  const fileSystem = loadFileSystem();
  const sharing = loadSharing();
  if (!fileSystem || !sharing || typeof sharing.shareAsync !== 'function' || !(hasFileApi(fileSystem) || hasLegacyApi(fileSystem))) {
    warnOnce('DownloadTrigger.native.modules', MISSING_MODULES_MESSAGE);
    throw new Error(MISSING_MODULES_MESSAGE);
  }

  const content = await resolveDownloadData(options.data);
  const mimeType = resolveMimeType(content, options.mimeType);
  const fileName = sanitizeFileName(options.fileName);

  let uri: string;
  if (hasFileApi(fileSystem)) {
    const file = new fileSystem.File(fileSystem.Paths.cache, fileName);
    // A previous download of the same name is replaced.
    if (file.exists) file.delete?.();
    file.create?.();
    file.write(typeof content === 'string' ? content : base64ToBytes(await blobToBase64(content)));
    uri = file.uri;
  } else {
    const directory = fileSystem.cacheDirectory.endsWith('/') ? fileSystem.cacheDirectory : `${fileSystem.cacheDirectory}/`;
    uri = `${directory}${fileName}`;
    if (typeof content === 'string') {
      await fileSystem.writeAsStringAsync(uri, content, { encoding: 'utf8' });
    } else {
      await fileSystem.writeAsStringAsync(uri, await blobToBase64(content), { encoding: 'base64' });
    }
  }

  if (typeof sharing.isAvailableAsync === 'function' && !(await sharing.isAvailableAsync())) {
    throw new Error('DownloadTrigger: sharing is not available on this device, so the file cannot be saved.');
  }
  await sharing.shareAsync(uri, { mimeType, dialogTitle: fileName });

  return { fileName, mimeType, uri };
}
