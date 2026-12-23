import React from 'react';
import { Text, View } from 'react-native';
import { act, render, screen } from '@testing-library/react';

import { useInViewport } from '../useInViewport';

type ObserverCallback = (entries: { isIntersecting: boolean }[]) => void;

class FakeIntersectionObserver {
  static instances: FakeIntersectionObserver[] = [];
  observed: Element[] = [];
  disconnected = false;
  constructor(public callback: ObserverCallback) {
    FakeIntersectionObserver.instances.push(this);
  }
  observe(element: Element) {
    this.observed.push(element);
  }
  disconnect() {
    this.disconnected = true;
  }
}

const globals = globalThis as { IntersectionObserver?: unknown };
const originalObserver = globals.IntersectionObserver;

beforeEach(() => {
  FakeIntersectionObserver.instances = [];
  globals.IntersectionObserver = FakeIntersectionObserver;
});

afterEach(() => {
  globals.IntersectionObserver = originalObserver;
});

function Target() {
  const { ref, inViewport } = useInViewport();
  return (
    <View ref={ref} testID="target">
      <Text>{inViewport ? 'inside' : 'outside'}</Text>
    </View>
  );
}

describe('useInViewport (web)', () => {
  it('observes the element and follows the observer', () => {
    render(<Target />);
    const [observer] = FakeIntersectionObserver.instances;
    expect(observer.observed).toEqual([screen.getByTestId('target')]);
    expect(screen.getByText('outside')).toBeTruthy();

    act(() => observer.callback([{ isIntersecting: true }]));
    expect(screen.getByText('inside')).toBeTruthy();

    act(() => observer.callback([{ isIntersecting: false }]));
    expect(screen.getByText('outside')).toBeTruthy();
  });

  it('disconnects the observer on unmount', () => {
    const { unmount } = render(<Target />);
    const [observer] = FakeIntersectionObserver.instances;
    unmount();
    expect(observer.disconnected).toBe(true);
  });

  it('check() measures against the window when there is no IntersectionObserver', () => {
    globals.IntersectionObserver = undefined;
    let check: () => void = () => {};
    function Manual() {
      const viewport = useInViewport();
      check = viewport.check;
      return (
        <View ref={viewport.ref} testID="manual">
          <Text>{viewport.inViewport ? 'inside' : 'outside'}</Text>
        </View>
      );
    }
    render(<Manual />);
    const element = screen.getByTestId('manual');
    element.getBoundingClientRect = () => ({ left: 0, top: 10, width: 100, height: 40 }) as DOMRect;
    act(() => check());
    expect(screen.getByText('inside')).toBeTruthy();

    element.getBoundingClientRect = () => ({ left: 0, top: 5000, width: 100, height: 40 }) as DOMRect;
    act(() => check());
    expect(screen.getByText('outside')).toBeTruthy();
  });
});
