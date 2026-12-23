import React from 'react';
import { Pressable, Text } from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';

import { DownloadTrigger } from '../DownloadTrigger';
import { downloadFile } from '../downloadFile';
import type { DownloadTriggerApi } from '../types';

jest.mock('../downloadFile', () => ({ downloadFile: jest.fn() }));

const mockDownloadFile = downloadFile as jest.MockedFunction<typeof downloadFile>;

const deferred = <T,>() => {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
};

const Trigger = ({ download, loading, error }: DownloadTriggerApi) => (
  <Pressable testID="trigger" onPress={download}>
    <Text>{loading ? 'Saving' : error ? `Failed: ${error.message}` : 'Save'}</Text>
  </Pressable>
);

beforeEach(() => {
  mockDownloadFile.mockReset();
});

describe('DownloadTrigger', () => {
  it('passes the file to downloadFile and reports loading until it settles', async () => {
    const pending = deferred<{ fileName: string; mimeType: string; uri?: string }>();
    mockDownloadFile.mockReturnValue(pending.promise);
    const onDownload = jest.fn();
    const api = render(
      <DownloadTrigger data="hello" fileName="hello.txt" mimeType="text/plain" onDownload={onDownload}>
        {Trigger}
      </DownloadTrigger>
    );
    expect(api.getByText('Save')).toBeTruthy();

    fireEvent.press(api.getByTestId('trigger'));
    expect(api.getByText('Saving')).toBeTruthy();
    expect(mockDownloadFile).toHaveBeenCalledWith({ data: 'hello', fileName: 'hello.txt', mimeType: 'text/plain' });
    expect(onDownload).not.toHaveBeenCalled();

    const result = { fileName: 'hello.txt', mimeType: 'text/plain', uri: 'file:///cache/hello.txt' };
    await act(async () => {
      pending.resolve(result);
    });
    expect(api.getByText('Save')).toBeTruthy();
    expect(onDownload).toHaveBeenCalledWith(result);
  });

  it('joins a download that is already running', async () => {
    const pending = deferred<{ fileName: string; mimeType: string }>();
    mockDownloadFile.mockReturnValue(pending.promise);
    const api = render(
      <DownloadTrigger data="x" fileName="x.txt">
        {Trigger}
      </DownloadTrigger>
    );
    fireEvent.press(api.getByTestId('trigger'));
    fireEvent.press(api.getByTestId('trigger'));
    expect(mockDownloadFile).toHaveBeenCalledTimes(1);
    await act(async () => {
      pending.resolve({ fileName: 'x.txt', mimeType: 'text/plain' });
    });
    fireEvent.press(api.getByTestId('trigger'));
    expect(mockDownloadFile).toHaveBeenCalledTimes(2);
    await act(async () => {});
  });

  it('exposes a failure through error and onError, and clears it on the next try', async () => {
    mockDownloadFile.mockRejectedValueOnce(new Error('expo-sharing is not installed'));
    const onError = jest.fn();
    const onDownload = jest.fn();
    const api = render(
      <DownloadTrigger data="x" fileName="x.txt" onError={onError} onDownload={onDownload}>
        {Trigger}
      </DownloadTrigger>
    );

    await act(async () => {
      fireEvent.press(api.getByTestId('trigger'));
    });
    expect(api.getByText('Failed: expo-sharing is not installed')).toBeTruthy();
    expect(onError).toHaveBeenCalledTimes(1);
    expect(onError.mock.calls[0][0]).toBeInstanceOf(Error);
    expect(onDownload).not.toHaveBeenCalled();

    mockDownloadFile.mockResolvedValueOnce({ fileName: 'x.txt', mimeType: 'text/plain' });
    await act(async () => {
      fireEvent.press(api.getByTestId('trigger'));
    });
    expect(api.getByText('Save')).toBeTruthy();
    expect(onDownload).toHaveBeenCalledTimes(1);
  });

  it('wraps a non-Error rejection and never rejects download()', async () => {
    mockDownloadFile.mockRejectedValueOnce('boom');
    const onError = jest.fn();
    let captured: DownloadTriggerApi | undefined;
    render(
      <DownloadTrigger data="x" fileName="x.txt" onError={onError}>
        {(api) => {
          captured = api;
          return null;
        }}
      </DownloadTrigger>
    );
    await act(async () => {
      await expect(captured!.download()).resolves.toBeUndefined();
    });
    expect(onError.mock.calls[0][0]).toBeInstanceOf(Error);
    expect(onError.mock.calls[0][0].message).toBe('boom');
    expect(captured!.error?.message).toBe('boom');
  });

  it('keeps download stable and reads the props current when it is called', async () => {
    mockDownloadFile.mockResolvedValue({ fileName: 'b.txt', mimeType: 'text/plain' });
    const seen: DownloadTriggerApi[] = [];
    const child = (api: DownloadTriggerApi) => {
      seen.push(api);
      return null;
    };
    const api = render(
      <DownloadTrigger data="a" fileName="a.txt">
        {child}
      </DownloadTrigger>
    );
    api.rerender(
      <DownloadTrigger data="b" fileName="b.txt">
        {child}
      </DownloadTrigger>
    );
    expect(seen[seen.length - 1].download).toBe(seen[0].download);
    await act(async () => {
      await seen[0].download();
    });
    expect(mockDownloadFile).toHaveBeenCalledWith({ data: 'b', fileName: 'b.txt', mimeType: undefined });
  });

  it('does not update state after unmount', async () => {
    const pending = deferred<{ fileName: string; mimeType: string }>();
    mockDownloadFile.mockReturnValue(pending.promise);
    const onDownload = jest.fn();
    const error = jest.spyOn(console, 'error').mockImplementation(() => {});
    const api = render(
      <DownloadTrigger data="x" fileName="x.txt" onDownload={onDownload}>
        {Trigger}
      </DownloadTrigger>
    );
    fireEvent.press(api.getByTestId('trigger'));
    api.unmount();
    await act(async () => {
      pending.resolve({ fileName: 'x.txt', mimeType: 'text/plain' });
    });
    expect(onDownload).toHaveBeenCalledTimes(1);
    expect(error).not.toHaveBeenCalled();
    error.mockRestore();
  });
});
