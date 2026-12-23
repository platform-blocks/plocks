import { base64ToBytes, blobToBase64, bytesToBase64, resolveMimeType, sanitizeFileName } from '../content';
import { downloadFile } from '../downloadFile';

type Written = { parts: unknown[]; content: string | Uint8Array | null; created: boolean; deleted: boolean };

const mockState = {
  fileSystem: 'file' as 'file' | 'legacy' | 'unusable',
  sharing: 'present' as 'present' | 'unavailable',
  existing: false,
  files: [] as Written[],
  legacyWrites: [] as { uri: string; content: string; options?: { encoding?: string } }[],
  shares: [] as { uri: string; options?: { mimeType?: string; dialogTitle?: string } }[],
};

jest.mock(
  'expo-file-system',
  () => {
    class File {
      record: Written;
      exists = mockState.existing;
      constructor(...parts: unknown[]) {
        this.record = { parts, content: null, created: false, deleted: false };
        mockState.files.push(this.record);
      }
      get uri() {
        return `file:///cache/${String(this.record.parts[1])}`;
      }
      delete() {
        this.record.deleted = true;
      }
      create() {
        this.record.created = true;
      }
      write(content: string | Uint8Array) {
        this.record.content = content;
      }
    }
    const writeAsStringAsync = async (uri: string, content: string, options?: { encoding?: string }) => {
      mockState.legacyWrites.push({ uri, content, options });
    };
    // Getters, so one loaded module can stand in for each API generation.
    return {
      get File() {
        return mockState.fileSystem === 'file' ? File : undefined;
      },
      get Paths() {
        return mockState.fileSystem === 'file' ? { cache: 'CACHE_DIR' } : undefined;
      },
      get cacheDirectory() {
        return mockState.fileSystem === 'legacy' ? 'file:///cache' : undefined;
      },
      get writeAsStringAsync() {
        return mockState.fileSystem === 'legacy' ? writeAsStringAsync : undefined;
      },
    };
  },
  { virtual: true }
);

jest.mock(
  'expo-sharing',
  () => ({
    isAvailableAsync: async () => mockState.sharing !== 'unavailable',
    shareAsync: async (uri: string, options?: { mimeType?: string; dialogTitle?: string }) => {
      mockState.shares.push({ uri, options });
    },
  }),
  { virtual: true }
);

const loadDownloadFile = () => downloadFile;

beforeEach(() => {
  mockState.fileSystem = 'file';
  mockState.sharing = 'present';
  mockState.existing = false;
  mockState.files = [];
  mockState.legacyWrites = [];
  mockState.shares = [];
});

describe('content helpers', () => {
  it('round-trips bytes through base64 at every padding length', () => {
    expect(bytesToBase64(new Uint8Array([]))).toBe('');
    expect(bytesToBase64(new Uint8Array([77]))).toBe('TQ==');
    expect(bytesToBase64(new Uint8Array([77, 97]))).toBe('TWE=');
    expect(bytesToBase64(new Uint8Array([77, 97, 110]))).toBe('TWFu');
    const bytes = new Uint8Array([0, 1, 2, 250, 255, 128, 64]);
    expect(Array.from(base64ToBytes(bytesToBase64(bytes)))).toEqual(Array.from(bytes));
    expect(Array.from(base64ToBytes('TQ=='))).toEqual([77]);
    expect(Array.from(base64ToBytes('TWE'))).toEqual([77, 97]);
  });

  it('defaults the MIME type by kind of content', () => {
    expect(resolveMimeType('text')).toBe('text/plain');
    expect(resolveMimeType('a,b', 'text/csv')).toBe('text/csv');
    expect(resolveMimeType(new Blob(['x'], { type: 'image/png' }))).toBe('image/png');
    expect(resolveMimeType(new Blob(['x']))).toBe('application/octet-stream');
  });

  it('reduces a file name to one safe path segment', () => {
    expect(sanitizeFileName('report.csv')).toBe('report.csv');
    expect(sanitizeFileName('../../etc/passwd')).toBe('_.._etc_passwd');
    expect(sanitizeFileName('a\\b:c?.txt')).toBe('a_b_c_.txt');
    expect(sanitizeFileName('   ')).toBe('download');
  });

  it('reads a blob through FileReader when the runtime has one', async () => {
    const original = (globalThis as { FileReader?: unknown }).FileReader;
    class FakeReader {
      result: string | null = null;
      error: Error | null = null;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      readAsDataURL() {
        this.result = 'data:application/octet-stream;base64,AQID';
        this.onload?.();
      }
    }
    (globalThis as { FileReader?: unknown }).FileReader = FakeReader;
    try {
      expect(await blobToBase64(new Blob(['ignored']))).toBe('AQID');
    } finally {
      (globalThis as { FileReader?: unknown }).FileReader = original;
    }
  });

  it('falls back to arrayBuffer() without FileReader', async () => {
    expect(typeof FileReader).toBe('undefined');
    expect(await blobToBase64(new Blob([new Uint8Array([1, 2, 3])]))).toBe('AQID');
  });
});

describe('downloadFile (native)', () => {
  it('writes text to the cache directory and opens the share sheet', async () => {
    const downloadFile = loadDownloadFile();
    const result = await downloadFile({ data: 'a,b\n1,2', fileName: 'report.csv', mimeType: 'text/csv' });

    expect(mockState.files).toHaveLength(1);
    expect(mockState.files[0]).toMatchObject({
      parts: ['CACHE_DIR', 'report.csv'],
      content: 'a,b\n1,2',
      created: true,
      deleted: false,
    });
    expect(mockState.shares).toEqual([
      { uri: 'file:///cache/report.csv', options: { mimeType: 'text/csv', dialogTitle: 'report.csv' } },
    ]);
    expect(result).toEqual({ fileName: 'report.csv', mimeType: 'text/csv', uri: 'file:///cache/report.csv' });
  });

  it('replaces a previous file of the same name', async () => {
    mockState.existing = true;
    await loadDownloadFile()({ data: 'x', fileName: 'notes.txt' });
    expect(mockState.files[0]).toMatchObject({ deleted: true, created: true, content: 'x' });
    expect(mockState.shares[0].options?.mimeType).toBe('text/plain');
  });

  it('writes binary data as bytes', async () => {
    const blob = new Blob([new Uint8Array([137, 80, 78, 71])], { type: 'image/png' });
    await loadDownloadFile()({ data: blob, fileName: 'pixel.png' });
    const written = mockState.files[0].content;
    expect(written).toBeInstanceOf(Uint8Array);
    expect(Array.from(written as Uint8Array)).toEqual([137, 80, 78, 71]);
    expect(mockState.shares[0].options?.mimeType).toBe('image/png');
  });

  it('calls a data function, sync or async, when the download starts', async () => {
    const downloadFile = loadDownloadFile();
    await downloadFile({ data: () => 'sync', fileName: 'a.txt' });
    await downloadFile({ data: async () => 'async', fileName: 'b.txt' });
    expect(mockState.files.map((file) => file.content)).toEqual(['sync', 'async']);
  });

  it('keeps the file name inside the cache directory', async () => {
    await loadDownloadFile()({ data: 'x', fileName: '../secrets/key.txt' });
    expect(mockState.files[0].parts[1]).toBe('_secrets_key.txt');
  });

  it('uses the function API of older expo-file-system versions, base64 for binary', async () => {
    mockState.fileSystem = 'legacy';
    const downloadFile = loadDownloadFile();
    await downloadFile({ data: 'hello', fileName: 'hello.txt' });
    await downloadFile({ data: new Blob([new Uint8Array([1, 2, 3])]), fileName: 'data.bin' });

    expect(mockState.legacyWrites).toEqual([
      { uri: 'file:///cache/hello.txt', content: 'hello', options: { encoding: 'utf8' } },
      { uri: 'file:///cache/data.bin', content: 'AQID', options: { encoding: 'base64' } },
    ]);
    expect(mockState.shares.map((share) => share.uri)).toEqual(['file:///cache/hello.txt', 'file:///cache/data.bin']);
    expect(mockState.shares[1].options?.mimeType).toBe('application/octet-stream');
  });

  it('rejects when the installed expo-file-system exposes neither API', async () => {
    mockState.fileSystem = 'unusable';
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      await expect(loadDownloadFile()({ data: 'x', fileName: 'a.txt' })).rejects.toThrow(/expo-file-system/);
      expect(mockState.shares).toHaveLength(0);
    } finally {
      warn.mockRestore();
    }
  });

  it('rejects when the device cannot share', async () => {
    mockState.sharing = 'unavailable';
    await expect(loadDownloadFile()({ data: 'x', fileName: 'a.txt' })).rejects.toThrow(/sharing is not available/);
    expect(mockState.shares).toHaveLength(0);
  });

  it('rejects when data is not a string or a blob', async () => {
    await expect(
      loadDownloadFile()({ data: (() => 42) as unknown as () => string, fileName: 'a.txt' })
    ).rejects.toThrow(/must be a string, a Blob/);
  });
});
