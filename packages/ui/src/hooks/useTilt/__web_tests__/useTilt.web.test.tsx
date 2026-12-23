import React from 'react';
import { View } from 'react-native';
import { act, render, screen } from '@testing-library/react';

import { ReducedMotionProvider } from '../../../core/motion';
import { useTilt, type UseTiltOptions, type UseTiltReturn } from '../useTilt';

const latest: { current: UseTiltReturn | null } = { current: null };

function Probe(props: UseTiltOptions) {
  const tilt = useTilt(props);
  latest.current = tilt;
  return <View testID="target" ref={tilt.ref} {...tilt.handlers} />;
}

const RECT = { left: 100, top: 50, width: 200, height: 100 };

function mount(options: UseTiltOptions = {}, wrap: (ui: React.ReactElement) => React.ReactElement = (ui) => ui) {
  const api = render(wrap(<Probe {...options} />));
  const target = screen.getByTestId('target');
  target.getBoundingClientRect = () => ({ ...RECT, right: 300, bottom: 150, x: 100, y: 50, toJSON: () => ({}) });
  return { api, target };
}

const pointer = (target: EventTarget, type: string, clientX = 0, clientY = 0) =>
  act(() => {
    target.dispatchEvent(new MouseEvent(type, { clientX, clientY, bubbles: type !== 'pointerleave' }));
  });

const orientation = (beta: number | null, gamma: number | null) =>
  act(() => {
    const event = new Event('deviceorientation');
    Object.assign(event, { beta, gamma });
    window.dispatchEvent(event);
  });

describe('useTilt (react-native-web DOM)', () => {
  it('needs no handlers on web', () => {
    mount();
    expect(Object.keys(latest.current!.handlers)).toHaveLength(0);
  });

  it('maps the pointer over the element to -1…1 and recentres on leave', () => {
    const onChange = jest.fn();
    const { target } = mount({ onChange });

    pointer(target, 'pointermove', 100, 150);
    expect(latest.current!.active).toBe(true);
    expect(onChange).toHaveBeenLastCalledWith({ roll: -1, tilt: 1 });

    pointer(target, 'pointermove', 250, 100);
    expect(onChange).toHaveBeenLastCalledWith({ roll: 0.5, tilt: 0 });

    pointer(target, 'pointerleave');
    expect(latest.current!.active).toBe(false);
    expect(onChange).toHaveBeenLastCalledWith({ roll: 0, tilt: 0 });
  });

  it('keeps the position on leave with reset off', () => {
    const onChange = jest.fn();
    const { target } = mount({ onChange, reset: false });
    pointer(target, 'pointermove', 300, 50);
    pointer(target, 'pointerleave');
    expect(onChange).toHaveBeenLastCalledWith({ roll: 1, tilt: -1 });
    expect(latest.current!.active).toBe(false);
  });

  it('tracks the whole window with trackWindow', () => {
    const onChange = jest.fn();
    mount({ onChange, trackWindow: true });
    pointer(window, 'pointermove', window.innerWidth, window.innerHeight / 2);
    expect(onChange).toHaveBeenLastCalledWith({ roll: 1, tilt: 0 });
    pointer(document.documentElement, 'pointerleave');
    expect(onChange).toHaveBeenLastCalledWith({ roll: 0, tilt: 0 });
  });

  it('follows deviceorientation relative to the first reading, skipping sensorless events', () => {
    const onChange = jest.fn();
    mount({ onChange, gyroscope: true });
    orientation(null, null);
    expect(onChange).not.toHaveBeenCalled();
    orientation(45, 0);
    orientation(60, -15);
    expect(onChange).toHaveBeenLastCalledWith({ roll: -0.5, tilt: 0.5 });
  });

  it('lets the pointer win over the gyroscope', () => {
    const onChange = jest.fn();
    const { target } = mount({ onChange, gyroscope: true });
    orientation(0, 0);
    pointer(target, 'pointermove', 300, 100);
    orientation(0, -30);
    expect(onChange).toHaveBeenLastCalledWith({ roll: 1, tilt: 0 });
  });

  it('asks for motion access on the first press where the browser requires it', () => {
    const requestPermission = jest.fn(() => Promise.resolve('granted'));
    const original = (globalThis as { DeviceOrientationEvent?: unknown }).DeviceOrientationEvent;
    (globalThis as { DeviceOrientationEvent?: unknown }).DeviceOrientationEvent = { requestPermission };
    const { target } = mount({ gyroscope: true });
    pointer(target, 'pointerdown');
    expect(requestPermission).toHaveBeenCalledTimes(1);
    (globalThis as { DeviceOrientationEvent?: unknown }).DeviceOrientationEvent = original;
  });

  it('does nothing when disabled or under reduced motion, and removes its listeners on unmount', () => {
    const onChange = jest.fn();
    const disabled = mount({ onChange, disabled: true });
    pointer(disabled.target, 'pointermove', 300, 100);
    expect(onChange).not.toHaveBeenCalled();
    disabled.api.unmount();

    const reduced = mount({ onChange, gyroscope: true }, (ui) => <ReducedMotionProvider reducedMotion>{ui}</ReducedMotionProvider>);
    pointer(reduced.target, 'pointermove', 300, 100);
    orientation(10, 10);
    orientation(20, 20);
    expect(onChange).not.toHaveBeenCalled();
    reduced.api.unmount();

    const live = mount({ onChange, trackWindow: true });
    live.api.unmount();
    pointer(window, 'pointermove', 5, 5);
    expect(onChange).not.toHaveBeenCalled();
  });
});
