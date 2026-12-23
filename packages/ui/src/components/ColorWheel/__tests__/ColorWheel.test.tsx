import React from 'react';
import { PanResponder, StyleSheet, Text, View } from 'react-native';
import { act, render } from '@testing-library/react-native';

import { ColorWheel } from '../ColorWheel';
import { angleFromPoint, hueToColor, normalizeHue } from '../color';

let panResponderSpy: jest.SpyInstance | undefined;

// `PanResponder.create` hands its config back as `panHandlers`, so the gesture
// surface carries the raw `onPanResponder*` callbacks as props.
beforeAll(() => {
  panResponderSpy = jest.spyOn(PanResponder, 'create').mockImplementation((config: any) => ({
    panHandlers: config,
  }));
});

afterAll(() => {
  panResponderSpy?.mockRestore();
});

/** `useDragGesture` derives the surface origin from `page − location` on grant. */
const pointer = (x: number, y: number) =>
  ({ nativeEvent: { locationX: x, locationY: y, pageX: x, pageY: y } }) as any;

describe('hueToColor', () => {
  it('maps the primary and secondary hues', () => {
    expect(hueToColor(0)).toBe('#ff0000');
    expect(hueToColor(60)).toBe('#ffff00');
    expect(hueToColor(120)).toBe('#00ff00');
    expect(hueToColor(180)).toBe('#00ffff');
    expect(hueToColor(240)).toBe('#0000ff');
    expect(hueToColor(300)).toBe('#ff00ff');
  });

  it('wraps hues outside 0–360', () => {
    expect(hueToColor(360)).toBe('#ff0000');
    expect(hueToColor(-120)).toBe('#0000ff');
    expect(hueToColor(480)).toBe('#00ff00');
  });

  it('applies saturation and lightness', () => {
    expect(hueToColor(210, 80, 40)).toBe('#1466b8');
    expect(hueToColor(0, 0, 50)).toBe('#808080');
    expect(hueToColor(90, 100, 100)).toBe('#ffffff');
    expect(hueToColor(90, 100, 0)).toBe('#000000');
  });

  it('clamps saturation and lightness and survives non-finite input', () => {
    expect(hueToColor(0, 250, 50)).toBe('#ff0000');
    expect(hueToColor(Number.NaN)).toBe('#ff0000');
  });
});

describe('angleFromPoint / normalizeHue', () => {
  it('measures clockwise from 12 o’clock', () => {
    expect(angleFromPoint(100, 0, 100, 100)).toBe(0);
    expect(angleFromPoint(200, 100, 100, 100)).toBe(90);
    expect(angleFromPoint(100, 200, 100, 100)).toBe(180);
    expect(angleFromPoint(0, 100, 100, 100)).toBe(270);
    expect(angleFromPoint(200, 0, 100, 100)).toBeCloseTo(45);
  });

  it('wraps into [0, 360)', () => {
    expect(normalizeHue(360)).toBe(0);
    expect(normalizeHue(-90)).toBe(270);
    expect(normalizeHue(725)).toBe(5);
    expect(Object.is(normalizeHue(-0), 0)).toBe(true);
  });
});

describe('ColorWheel', () => {
  const surfaceOf = (api: ReturnType<typeof render>) => api.getByTestId('wheel-surface');
  const arcsOf = (api: ReturnType<typeof render>) =>
    api.UNSAFE_getAllByType(View).filter((node) => typeof node.props.d === 'string');

  it('sets the hue from the press angle, follows the drag and reports the release', () => {
    const onChange = jest.fn();
    const onChangeEnd = jest.fn();
    const api = render(<ColorWheel testID="wheel" onChange={onChange} onChangeEnd={onChangeEnd} />);

    act(() => surfaceOf(api).props.onPanResponderGrant(pointer(190, 100)));
    expect(onChange).toHaveBeenLastCalledWith(90);
    act(() => surfaceOf(api).props.onPanResponderMove(pointer(100, 190), {}));
    expect(onChange).toHaveBeenLastCalledWith(180);
    // The finger may leave the ring; the angle still tracks it.
    act(() => surfaceOf(api).props.onPanResponderMove(pointer(-300, 100), {}));
    expect(onChange).toHaveBeenLastCalledWith(270);
    expect(onChangeEnd).not.toHaveBeenCalled();

    act(() => surfaceOf(api).props.onPanResponderRelease(pointer(-300, 100), {}));
    expect(onChangeEnd).toHaveBeenCalledTimes(1);
    expect(onChangeEnd).toHaveBeenCalledWith(270);
  });

  it('ignores a press in the hole', () => {
    const onChange = jest.fn();
    const onChangeEnd = jest.fn();
    const api = render(<ColorWheel testID="wheel" defaultValue={40} onChange={onChange} onChangeEnd={onChangeEnd} />);
    act(() => surfaceOf(api).props.onPanResponderGrant(pointer(104, 100)));
    act(() => surfaceOf(api).props.onPanResponderMove(pointer(190, 100), {}));
    act(() => surfaceOf(api).props.onPanResponderRelease(pointer(190, 100), {}));
    expect(onChange).not.toHaveBeenCalled();
    expect(onChangeEnd).not.toHaveBeenCalled();
  });

  it('snaps a drag to the step', () => {
    const onChange = jest.fn();
    const api = render(<ColorWheel testID="wheel" step={45} onChange={onChange} />);
    // ~100° clockwise from the top.
    act(() => surfaceOf(api).props.onPanResponderGrant(pointer(190, 116)));
    expect(onChange).toHaveBeenLastCalledWith(90);
  });

  it('reports but does not move when controlled', () => {
    const onChange = jest.fn();
    const api = render(<ColorWheel testID="wheel" value={120} onChange={onChange} />);
    act(() => surfaceOf(api).props.onPanResponderGrant(pointer(190, 100)));
    expect(onChange).toHaveBeenCalledWith(90);
    expect(surfaceOf(api).props['aria-valuenow']).toBe(120);
  });

  it('places the thumb on the ring at the hue and paints it that hue', () => {
    const api = render(<ColorWheel testID="wheel" value={90} size={200} thickness={24} thumbSize={32} />);
    const thumb = StyleSheet.flatten(api.getByTestId('wheel-thumb').props.style);
    // Ring radius = 100 − 4 (thumb overhang) − 12 = 84, so the thumb center is (184, 100).
    expect(thumb.transform).toEqual([{ translateX: 168 }, { translateY: 84 }]);
    expect(thumb.backgroundColor).toBe('#80ff00');
    expect(thumb).toMatchObject({ width: 32, height: 32, borderRadius: 16 });
  });

  it('hides the thumb with withThumb={false}', () => {
    const api = render(<ColorWheel testID="wheel" withThumb={false} />);
    expect(api.queryByTestId('wheel-thumb')).toBeNull();
  });

  it('draws the spectrum by default and one blended arc per custom color', () => {
    const spectrum = render(<ColorWheel testID="wheel" />);
    expect(arcsOf(spectrum)).toHaveLength(24);

    const custom = render(<ColorWheel testID="wheel" colors={['#111111', '#222222', '#333333']} />);
    const arcs = arcsOf(custom);
    expect(arcs).toHaveLength(3);
    const stopColors = custom
      .UNSAFE_getAllByType(View)
      .filter((node) => typeof node.props.stopColor === 'string')
      .map((node) => node.props.stopColor);
    // Each arc blends its color into the next; the last closes the loop.
    expect(stopColors).toEqual(['#111111', '#222222', '#222222', '#333333', '#333333', '#111111']);
  });

  it('uses saturation and lightness for the default ring', () => {
    const api = render(<ColorWheel testID="wheel" saturation={0} lightness={50} />);
    const stopColors = api
      .UNSAFE_getAllByType(View)
      .filter((node) => typeof node.props.stopColor === 'string')
      .map((node) => node.props.stopColor);
    expect(new Set(stopColors)).toEqual(new Set(['#808080']));
  });

  it('is an adjustable control whose steps wrap around', () => {
    const onChange = jest.fn();
    const onChangeEnd = jest.fn();
    const api = render(<ColorWheel testID="wheel" defaultValue={359} onChange={onChange} onChangeEnd={onChangeEnd} />);
    const surface = surfaceOf(api);
    expect(surface.props.accessible).toBe(true);
    expect(surface.props['aria-label'] ?? surface.props.accessibilityLabel).toBe('Hue');
    expect(surface.props['aria-valuetext']).toBe('359°');

    act(() => surface.props.onAccessibilityAction({ nativeEvent: { actionName: 'increment' } }));
    expect(onChange).toHaveBeenLastCalledWith(0);
    expect(onChangeEnd).toHaveBeenLastCalledWith(0);
    act(() => surfaceOf(api).props.onAccessibilityAction({ nativeEvent: { actionName: 'decrement' } }));
    expect(onChange).toHaveBeenLastCalledWith(359);
  });

  it('ignores gestures while disabled', () => {
    const onChange = jest.fn();
    const api = render(<ColorWheel testID="wheel" disabled onChange={onChange} />);
    expect(surfaceOf(api).props.onStartShouldSetPanResponder()).toBe(false);
    act(() => surfaceOf(api).props.onPanResponderGrant(pointer(190, 100)));
    expect(onChange).not.toHaveBeenCalled();
    expect(StyleSheet.flatten(api.getByTestId('wheel').props.style).opacity).toBe(0.5);
  });

  it('renders children in the center', () => {
    const api = render(
      <ColorWheel testID="wheel">
        <Text>210°</Text>
      </ColorWheel>
    );
    expect(api.getByText('210°')).toBeTruthy();
  });
});
