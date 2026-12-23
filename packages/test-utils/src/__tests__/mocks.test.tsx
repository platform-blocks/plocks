import React from 'react';
import { Text, View } from 'react-native';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Gesture, GestureDetector, GestureHandlerRootView } from 'react-native-gesture-handler';

import { act, render, screen, setDefaultRect } from '@plocks/test-utils/native';
import type { MockGesture } from '@plocks/test-utils/mocks/gesture-handler';

describe('jest-setup mocks (native)', () => {
  it('reanimated: shared values persist and animations finish at once', () => {
    const done = jest.fn();
    let shared: { value: number } | undefined;
    function Box() {
      const opacity = useSharedValue(0);
      shared = opacity;
      const style = useAnimatedStyle(() => ({ opacity: opacity.value }));
      return <Animated.View testID="box" style={style} />;
    }
    const view = render(<Box />);
    const first = shared;
    act(() => {
      shared!.value = withTiming(1, { duration: 300 }, done);
    });
    view.rerender(<Box />);
    expect(shared).toBe(first);
    expect(done).toHaveBeenCalledWith(true);
    expect(screen.getByTestId('box').props.style.opacity).toBe(1);
  });

  it('gesture handler: detectors render children and gestures record their callbacks', () => {
    const onEnd = jest.fn();
    const pan = Gesture.Pan().minDistance(10).onUpdate(() => {}).onEnd(onEnd) as unknown as MockGesture;
    render(
      <GestureHandlerRootView>
        <GestureDetector gesture={pan as never}>
          <Text>Swipe me</Text>
        </GestureDetector>
      </GestureHandlerRootView>
    );
    expect(screen.getByText('Swipe me')).toBeTruthy();
    expect(pan.type).toBe('Pan');
    expect(pan.config.minDistance).toEqual([10]);
    pan.handlers.onEnd({ translationX: 120 });
    expect(onEnd).toHaveBeenCalledWith({ translationX: 120 });
    expect((Gesture.Race(pan as never) as unknown as MockGesture).gestures).toEqual([pan]);
  });

  it('optional native modules are replaced when installed', async () => {
    const haptics = require('expo-haptics');
    await haptics.impactAsync(haptics.ImpactFeedbackStyle.Light);
    expect(haptics.impactAsync).toHaveBeenCalledWith('light');

    const clipboard = require('expo-clipboard');
    await clipboard.setStringAsync('copied');
    expect(await clipboard.getStringAsync()).toBe('copied');

    expect(require('expo-linear-gradient').LinearGradient).toBe(View);

    const storageModule = require('@react-native-async-storage/async-storage');
    const storage = storageModule.default ?? storageModule;
    await storage.setItem('key', 'value');
    expect(await storage.getItem('key')).toBe('value');
  });

  it('host views measure as the default box, reset after each test', () => {
    const measured = jest.fn();
    render(<View testID="box" />);
    const instance = screen.getByTestId('box').parent!.instance;
    instance.measure(measured);
    expect(measured).toHaveBeenLastCalledWith(0, 0, 320, 40, 0, 0);

    setDefaultRect({ x: 5, width: 100 });
    instance.measureInWindow(measured);
    expect(measured).toHaveBeenLastCalledWith(5, 0, 100, 40);
    instance.measureLayout(null, measured);
    expect(measured).toHaveBeenLastCalledWith(5, 0, 100, 40);
  });

  it('…and the default box is back', () => {
    const measured = jest.fn();
    render(<View testID="box" />);
    screen.getByTestId('box').parent!.instance.measureInWindow(measured);
    expect(measured).toHaveBeenCalledWith(0, 0, 320, 40);
  });

  it('requestAnimationFrame is cancelable', () => {
    jest.useFakeTimers();
    const frame = jest.fn();
    const id = requestAnimationFrame(frame);
    cancelAnimationFrame(id);
    requestAnimationFrame(frame);
    jest.runOnlyPendingTimers();
    expect(frame).toHaveBeenCalledTimes(1);
    jest.useRealTimers();
  });
});
