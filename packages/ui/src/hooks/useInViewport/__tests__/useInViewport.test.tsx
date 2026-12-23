import { act, renderHook } from '@testing-library/react-native';
import { Dimensions } from 'react-native';

import { useInViewport } from '../useInViewport';

type Rect = [x: number, y: number, width: number, height: number];
type ChangeHandler = () => void;

let dimensionHandlers: ChangeHandler[] = [];

/** A stand-in for a native host instance whose position the test controls. */
interface FakeNode {
  rect: Rect;
  measureInWindow: (callback: (...rect: Rect) => void) => void;
}

function createNode(initial: Rect): FakeNode {
  const node: FakeNode = {
    rect: initial,
    measureInWindow: (callback) => callback(...node.rect),
  };
  return node;
}

beforeEach(() => {
  jest.useFakeTimers();
  dimensionHandlers = [];
  jest.spyOn(Dimensions, 'get').mockImplementation(() => ({ width: 400, height: 800, scale: 2, fontScale: 1 }));
  jest.spyOn(Dimensions, 'addEventListener').mockImplementation(((_type: string, handler: ChangeHandler) => {
    dimensionHandlers.push(handler);
    return { remove: () => { dimensionHandlers = dimensionHandlers.filter((h) => h !== handler); } };
  }) as never);
});

afterEach(() => {
  jest.restoreAllMocks();
  jest.useRealTimers();
});

const attach = (node: FakeNode) => {
  const hook = renderHook(() => useInViewport<FakeNode>());
  act(() => {
    hook.result.current.ref(node);
    jest.advanceTimersByTime(50); // the post-layout measurement frame
  });
  return hook;
};

describe('useInViewport (native)', () => {
  it('is false before anything is measured', () => {
    const { result } = renderHook(() => useInViewport());
    expect(result.current.inViewport).toBe(false);
  });

  it('measures once the ref attaches', () => {
    const { result } = attach(createNode([0, 100, 200, 50]));
    expect(result.current.inViewport).toBe(true);
  });

  it('re-measures when check() is called, as from onScroll', () => {
    const node = createNode([0, 1200, 200, 50]);
    const { result } = attach(node);
    expect(result.current.inViewport).toBe(false);

    node.rect = [0, 780, 200, 50]; // 20pt peeking in at the bottom
    act(() => result.current.check());
    expect(result.current.inViewport).toBe(true);

    node.rect = [0, -50, 200, 50]; // fully above the top edge
    act(() => result.current.check());
    expect(result.current.inViewport).toBe(false);
  });

  it('treats unmeasurable and zero-size elements as outside', () => {
    const node = createNode([0, 0, 0, 0]);
    const { result } = attach(node);
    expect(result.current.inViewport).toBe(false);
    node.rect = [NaN, NaN, NaN, NaN];
    act(() => result.current.check());
    expect(result.current.inViewport).toBe(false);
  });

  it('re-measures when the window changes size', () => {
    const node = createNode([500, 100, 100, 100]);
    const { result } = attach(node);
    expect(result.current.inViewport).toBe(false);
    (Dimensions.get as jest.Mock).mockImplementation(() => ({ width: 800, height: 400, scale: 2, fontScale: 1 }));
    act(() => dimensionHandlers.forEach((handler) => handler()));
    expect(result.current.inViewport).toBe(true);
  });

  it('resets when the element detaches and keeps ref and check stable', () => {
    const { result, unmount } = attach(createNode([0, 0, 100, 100]));
    const { ref, check } = result.current;
    expect(result.current.inViewport).toBe(true);
    act(() => result.current.ref(null));
    expect(result.current.inViewport).toBe(false);
    expect(result.current.ref).toBe(ref);
    expect(result.current.check).toBe(check);
    unmount();
    expect(dimensionHandlers).toHaveLength(0);
  });
});
