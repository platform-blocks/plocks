import React from 'react';
import { Pressable, Text } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { DownloadTrigger } from '../DownloadTrigger';
import { downloadFile } from '../downloadFile';

/** jsdom's Blob has no `text()`; FileReader reads it back. */
const readBlob = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsText(blob);
  });

describe('downloadFile (web)', () => {
  let createObjectURL: jest.Mock;
  let revokeObjectURL: jest.Mock;
  let clicks: { href: string; download: string; attached: boolean }[];
  let clickSpy: jest.SpyInstance;

  beforeEach(() => {
    jest.useFakeTimers();
    createObjectURL = jest.fn(() => 'blob:mock-url');
    revokeObjectURL = jest.fn();
    Object.defineProperty(URL, 'createObjectURL', { configurable: true, writable: true, value: createObjectURL });
    Object.defineProperty(URL, 'revokeObjectURL', { configurable: true, writable: true, value: revokeObjectURL });
    clicks = [];
    clickSpy = jest.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      clicks.push({ href: this.href, download: this.download, attached: document.body.contains(this) });
    });
  });

  afterEach(() => {
    clickSpy.mockRestore();
    jest.useRealTimers();
  });

  it('clicks a temporary download link to an object URL, then removes and revokes it', async () => {
    const result = await downloadFile({ data: 'a,b\n1,2', fileName: 'report.csv', mimeType: 'text/csv' });

    expect(clicks).toEqual([{ href: 'blob:mock-url', download: 'report.csv', attached: true }]);
    expect(document.querySelector('a[download]')).toBeNull();
    const blob = createObjectURL.mock.calls[0][0] as Blob;
    expect(blob.type).toBe('text/csv');
    expect(result).toEqual({ fileName: 'report.csv', mimeType: 'text/csv' });

    expect(revokeObjectURL).not.toHaveBeenCalled();
    jest.runAllTimers();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock-url');
  });

  it('defaults strings to text/plain and keeps their content', async () => {
    jest.useRealTimers();
    await downloadFile({ data: 'héllo', fileName: 'note.txt' });
    const blob = createObjectURL.mock.calls[0][0] as Blob;
    expect(blob.type).toBe('text/plain');
    expect(await readBlob(blob)).toBe('héllo');
  });

  it('passes a Blob through, retyping it only when mimeType differs', async () => {
    const png = new Blob([new Uint8Array([1, 2, 3])], { type: 'image/png' });
    await downloadFile({ data: png, fileName: 'a.png' });
    expect(createObjectURL.mock.calls[0][0]).toBe(png);

    await downloadFile({ data: png, fileName: 'a.bin', mimeType: 'application/octet-stream' });
    const retyped = createObjectURL.mock.calls[1][0] as Blob;
    expect(retyped).not.toBe(png);
    expect(retyped.type).toBe('application/octet-stream');
    expect(retyped.size).toBe(3);
  });

  it('awaits a data function before downloading', async () => {
    const data = jest.fn(async () => '{"ok":true}');
    await downloadFile({ data, fileName: 'data.json', mimeType: 'application/json' });
    expect(data).toHaveBeenCalledTimes(1);
    expect(clicks[0].download).toBe('data.json');
  });

  it('rejects without touching the DOM when the data function throws', async () => {
    await expect(
      downloadFile({
        data: () => {
          throw new Error('export failed');
        },
        fileName: 'x.txt',
      })
    ).rejects.toThrow('export failed');
    expect(createObjectURL).not.toHaveBeenCalled();
    expect(clicks).toHaveLength(0);
  });

  it('downloads from any trigger element through the render function', async () => {
    const onDownload = jest.fn();
    render(
      <DownloadTrigger data="hello" fileName="hello.txt" onDownload={onDownload}>
        {({ download, loading }) => (
          <Pressable role="button" onPress={download} aria-busy={loading}>
            <Text>Save</Text>
          </Pressable>
        )}
      </DownloadTrigger>
    );
    await act(async () => {
      fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    });
    expect(clicks).toEqual([{ href: 'blob:mock-url', download: 'hello.txt', attached: true }]);
    expect(onDownload).toHaveBeenCalledWith({ fileName: 'hello.txt', mimeType: 'text/plain' });
  });

  it('reports a failing export through the render function', async () => {
    const onError = jest.fn();
    render(
      <DownloadTrigger
        data={async () => {
          throw new Error('export failed');
        }}
        fileName="x.txt"
        onError={onError}
      >
        {({ download, error }) => (
          <Pressable role="button" onPress={download}>
            <Text>{error ? error.message : 'Save'}</Text>
          </Pressable>
        )}
      </DownloadTrigger>
    );
    await act(async () => {
      fireEvent.click(screen.getByRole('button'));
    });
    expect(screen.getByText('export failed')).toBeTruthy();
    expect(onError).toHaveBeenCalledTimes(1);
    expect(clicks).toHaveLength(0);
  });
});
