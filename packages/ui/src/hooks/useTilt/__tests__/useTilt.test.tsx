import React from 'react';
import { View } from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';

import { ReducedMotionProvider } from '../../../core/motion';
import { resetOptionalModuleCache } from '../../../utils/optionalModule';
import { useTilt, type UseTiltOptions, type UseTiltReturn } from '../useTilt';

type MotionListener = (measurement: { rotation?: { beta?: number; gamma?: number } | null }) => void;
const mockSensors = {
  listeners: new Set<MotionListener>(),
  remove: jest.fn(),
};

jest.mock(
  'expo-sensors',
  () => ({
    DeviceMotion: {
      setUpdateInterval: jest.fn(),
      addListener: (listener: MotionListener) => {
        mockSensors.listeners.add(listener);
        return {
          remove: () => {
            mockSensors.listeners.delete(listener);
            mockSensors.remove();
          },
        };
      },
    },
  }),
  { virtual: true }
);

const RECT = { x: 100, y: 50, width: 200, height: 100 };
const DEG = Math.PI / 180;

function setup(options: UseTiltOptions = {}, rect = RECT) {
  const latest: { current: UseTiltReturn | null } = { current: null };
  function Probe(props: UseTiltOptions) {
    const tilt = useTilt(props);
    latest.current = tilt;
    const { ref } = tilt;
    const attach = React.useCallback(
      (node: View | null) => {
        if (node) {
          (node as unknown as { measureInWindow: unknown }).measureInWindow = (
            callback: (x: number, y: number, width: number, height: number) => void
          ) => callback(rect.x, rect.y, rect.width, rect.height);
        }
        ref(node);
      },
      [ref]
    );
    return <View testID="target" ref={attach} {...tilt.handlers} />;
  }
  const api = render(<Probe {...options} />);
  const target = () => api.getByTestId('target');
  const touch = (type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel', pageX = 0, pageY = 0) =>
    fireEvent(target(), type, { nativeEvent: { pageX, pageY } });
  return { api, latest: () => latest.current!, touch, rerender: (next: UseTiltOptions) => api.rerender(<Probe {...next} />) };
}

const emitRotation = (betaDeg: number, gammaDeg: number) =>
  act(() => {
    mockSensors.listeners.forEach((listener) => listener({ rotation: { beta: betaDeg * DEG, gamma: gammaDeg * DEG } }));
  });

describe('useTilt (native)', () => {
  beforeEach(() => {
    resetOptionalModuleCache();
    mockSensors.listeners.clear();
    mockSensors.remove.mockClear();
  });

  it('starts centred and inactive', () => {
    const { latest } = setup();
    expect(latest().roll.value).toBe(0);
    expect(latest().tilt.value).toBe(0);
    expect(latest().active).toBe(false);
  });

  it('maps the touch position over the element to -1…1', () => {
    const onChange = jest.fn();
    const { latest, touch } = setup({ onChange });

    touch('touchStart', 100, 50); // top-left corner
    expect(latest().active).toBe(true);
    expect(latest().roll.value).toBe(-1);
    expect(latest().tilt.value).toBe(-1);

    touch('touchMove', 250, 100); // three quarters across, centre height
    expect(latest().roll.value).toBeCloseTo(0.5);
    expect(latest().tilt.value).toBe(0);
    expect(onChange).toHaveBeenLastCalledWith({ roll: expect.closeTo(0.5), tilt: 0 });

    touch('touchMove', 900, 900); // dragged far outside: clamped
    expect(latest().roll.value).toBe(1);
    expect(latest().tilt.value).toBe(1);
  });

  it('returns to the centre when the touch ends', () => {
    const onChange = jest.fn();
    const { latest, touch } = setup({ onChange });
    touch('touchStart', 300, 150);
    expect(latest().roll.value).toBe(1);
    touch('touchEnd');
    expect(latest().active).toBe(false);
    expect(latest().roll.value).toBe(0);
    expect(latest().tilt.value).toBe(0);
    expect(onChange).toHaveBeenLastCalledWith({ roll: 0, tilt: 0 });
  });

  it('keeps the last position with reset off, also when the touch is cancelled', () => {
    const { latest, touch } = setup({ reset: false });
    touch('touchStart', 300, 50);
    touch('touchCancel');
    expect(latest().active).toBe(false);
    expect(latest().roll.value).toBe(1);
    expect(latest().tilt.value).toBe(-1);
  });

  it('scales the output by max', () => {
    const { latest, touch } = setup({ max: 15 });
    touch('touchStart', 300, 100);
    expect(latest().roll.value).toBe(15);
    touch('touchMove', 150, 100);
    expect(latest().roll.value).toBeCloseTo(-7.5);
  });

  it('measures against the window with trackWindow', () => {
    const { Dimensions } = require('react-native');
    const { width, height } = Dimensions.get('window');
    const { latest, touch } = setup({ trackWindow: true });
    touch('touchStart', width, height / 2);
    expect(latest().roll.value).toBe(1);
    expect(latest().tilt.value).toBeCloseTo(0);
  });

  it('ignores touches and recentres while disabled', () => {
    const { latest, touch, rerender } = setup();
    touch('touchStart', 300, 150);
    expect(latest().roll.value).toBe(1);
    rerender({ disabled: true });
    expect(latest().roll.value).toBe(0);
    expect(latest().active).toBe(false);
    touch('touchStart', 300, 150);
    touch('touchMove', 300, 150);
    expect(latest().roll.value).toBe(0);
    expect(latest().active).toBe(false);
  });

  it('does not track under reduced motion', () => {
    const latest: { current: UseTiltReturn | null } = { current: null };
    function Probe() {
      const tilt = useTilt();
      latest.current = tilt;
      return <View testID="target" ref={tilt.ref} {...tilt.handlers} />;
    }
    const api = render(<ReducedMotionProvider reducedMotion><Probe /></ReducedMotionProvider>);
    fireEvent(api.getByTestId('target'), 'touchStart', { nativeEvent: { pageX: 0, pageY: 0 } });
    expect(latest.current!.active).toBe(false);
    expect(latest.current!.roll.value).toBe(0);
  });

  it('keeps ref, handlers and shared values stable across renders', () => {
    const { latest, rerender } = setup({ max: 1 });
    const first = latest();
    rerender({ max: 2, onChange: () => {} });
    expect(latest().ref).toBe(first.ref);
    expect(latest().handlers).toBe(first.handlers);
    expect(latest().roll).toBe(first.roll);
    expect(latest().tilt).toBe(first.tilt);
  });

  describe('gyroscope', () => {
    it('follows the device relative to its first pose (expo-sensors)', () => {
      const { latest } = setup({ gyroscope: true });
      expect(mockSensors.listeners.size).toBe(1);
      emitRotation(40, 0); // neutral pose
      expect(latest().roll.value).toBe(0);
      emitRotation(55, -30);
      expect(latest().tilt.value).toBeCloseTo(0.5);
      expect(latest().roll.value).toBeCloseTo(-1);
      emitRotation(140, 90);
      expect(latest().tilt.value).toBe(1);
      expect(latest().roll.value).toBe(1);
    });

    it('lets a touch take over, and unsubscribes on unmount', () => {
      const { latest, touch, api } = setup({ gyroscope: true });
      emitRotation(0, 0);
      touch('touchStart', 100, 100);
      emitRotation(0, 30);
      expect(latest().roll.value).toBe(-1);
      api.unmount();
      expect(mockSensors.listeners.size).toBe(0);
      expect(mockSensors.remove).toHaveBeenCalledTimes(1);
    });

    it('does not subscribe without the option', () => {
      setup();
      expect(mockSensors.listeners.size).toBe(0);
    });
  });
});
