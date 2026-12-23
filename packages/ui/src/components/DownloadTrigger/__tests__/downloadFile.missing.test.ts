import { downloadFile } from '../downloadFile';

// Neither optional package is installed: requiring them throws, as it does in
// an app that never added them.
jest.mock(
  'expo-file-system',
  () => {
    throw new Error("Cannot find module 'expo-file-system'");
  },
  { virtual: true }
);
jest.mock(
  'expo-sharing',
  () => {
    throw new Error("Cannot find module 'expo-sharing'");
  },
  { virtual: true }
);

describe('downloadFile (native) without the optional expo packages', () => {
  it('rejects naming the packages to install, reads no data, and warns once', async () => {
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      const data = jest.fn(() => 'never read');
      await expect(downloadFile({ data, fileName: 'a.txt' })).rejects.toThrow(
        /expo-file-system.*expo-sharing.*npx expo install expo-file-system expo-sharing/
      );
      await expect(downloadFile({ data, fileName: 'a.txt' })).rejects.toThrow(/expo-sharing/);

      expect(data).not.toHaveBeenCalled();
      const warnings = warn.mock.calls.filter(([message]) => String(message).includes('DownloadTrigger'));
      expect(warnings).toHaveLength(1);
    } finally {
      warn.mockRestore();
    }
  });
});
