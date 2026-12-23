import { act, renderHook } from '@testing-library/react-native';
import { Dimensions } from 'react-native';

import { resetViewportStore } from '../../../core/responsive/viewportStore';
import { useOrientation } from '../useOrientation';

type ChangeHandler = () => void;

let size = { width: 390, height: 844 };
let handlers: ChangeHandler[] = [];

beforeEach(() => {
  resetViewportStore();
  size = { width: 390, height: 844 };
  handlers = [];
  jest.spyOn(Dimensions, 'get').mockImplementation(() => ({ ...size, scale: 2, fontScale: 1 }));
  jest.spyOn(Dimensions, 'addEventListener').mockImplementation(((_type: string, handler: ChangeHandler) => {
    handlers.push(handler);
    return { remove: () => { handlers = handlers.filter((h) => h !== handler); } };
  }) as never);
});

afterEach(() => {
  jest.restoreAllMocks();
  resetViewportStore();
});

const resize = (width: number, height: number) => {
  size = { width, height };
  act(() => handlers.forEach((handler) => handler()));
};

describe('useOrientation', () => {
  it('reports portrait for a tall window', () => {
    const { result } = renderHook(() => useOrientation());
    expect(result.current).toEqual({ orientation: 'portrait', width: 390, height: 844 });
  });

  it('updates when the device rotates', () => {
    const { result } = renderHook(() => useOrientation());
    resize(844, 390);
    expect(result.current).toEqual({ orientation: 'landscape', width: 844, height: 390 });
  });

  it('treats a square window as landscape, like useDeviceInfo', () => {
    const { result } = renderHook(() => useOrientation());
    resize(500, 500);
    expect(result.current.orientation).toBe('landscape');
  });

  it('keeps the same object while the size is unchanged', () => {
    const { result, rerender } = renderHook(() => useOrientation());
    const first = result.current;
    rerender({});
    expect(result.current).toBe(first);
  });
});
