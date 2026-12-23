import React from 'react';
import { PanResponder, StyleSheet, Text, View } from 'react-native';
import { act, render } from '@testing-library/react-native';

import { DirectionProvider } from '../../../core/providers/DirectionProvider';
import { CompareSlider } from '../CompareSlider';
import type { CompareSliderHandleState } from '../types';

let panResponderSpy: jest.SpyInstance | undefined;

// `PanResponder.create` hands its config back as `panHandlers`, so the root
// view carries the raw `onPanResponder*` callbacks as props.
beforeAll(() => {
  panResponderSpy = jest.spyOn(PanResponder, 'create').mockImplementation((config: any) => ({
    panHandlers: config,
  }));
});

afterAll(() => {
  panResponderSpy?.mockRestore();
});

type Api = ReturnType<typeof render>;

const surfaceOf = (api: Api) => {
  const surface = api
    .UNSAFE_getAllByType(View)
    .find((instance) => typeof instance.props.onPanResponderGrant === 'function');
  if (!surface) throw new Error('No gesture surface');
  return surface;
};

/** `useDragGesture` derives the surface origin from `page − location` on grant. */
const pointer = (x: number, y = 0) =>
  ({ nativeEvent: { locationX: x, locationY: y, pageX: x, pageY: y } }) as any;

const layout = (api: Api, width = 200, height = 100) => {
  act(() => {
    surfaceOf(api).props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width, height } } });
  });
};

const flat = (api: Api, testID: string) => StyleSheet.flatten(api.getByTestId(testID).props.style);

const renderSlider = (props: Partial<React.ComponentProps<typeof CompareSlider>> = {}) =>
  render(
    <CompareSlider
      testID="cs"
      w={200}
      h={100}
      before={<Text>Before</Text>}
      after={<Text>After</Text>}
      {...props}
    />
  );

describe('CompareSlider', () => {
  it('renders both layers and starts at 50%', () => {
    const api = renderSlider();
    expect(api.getByText('Before')).toBeTruthy();
    expect(api.getByText('After')).toBeTruthy();
    expect(flat(api, 'cs-before')).toMatchObject({ width: '50%', height: '100%', overflow: 'hidden' });
  });

  it('keeps the clipped layer at the full container size once measured', () => {
    const api = renderSlider({ defaultValue: 25 });
    layout(api, 320, 180);
    const clip = api.getByTestId('cs-before');
    expect(StyleSheet.flatten(clip.props.style).width).toBe('25%');
    const content = StyleSheet.flatten(clip.children[0] && (clip.children[0] as any).props.style);
    expect(content).toMatchObject({ width: 320, height: 180 });
  });

  it('jumps to a press, follows the drag and reports the release', () => {
    const onChange = jest.fn();
    const onChangeEnd = jest.fn();
    const api = renderSlider({ onChange, onChangeEnd });
    layout(api);

    act(() => surfaceOf(api).props.onPanResponderGrant(pointer(50)));
    expect(onChange).toHaveBeenLastCalledWith(25);
    expect(flat(api, 'cs-before').width).toBe('25%');

    act(() => surfaceOf(api).props.onPanResponderMove(pointer(150), {}));
    expect(onChange).toHaveBeenLastCalledWith(75);

    // Past the edge clamps.
    act(() => surfaceOf(api).props.onPanResponderMove(pointer(400), {}));
    expect(onChange).toHaveBeenLastCalledWith(100);
    expect(onChangeEnd).not.toHaveBeenCalled();

    act(() => surfaceOf(api).props.onPanResponderRelease(pointer(400), {}));
    expect(onChangeEnd).toHaveBeenCalledTimes(1);
    expect(onChangeEnd).toHaveBeenCalledWith(100);
  });

  it('reports but does not move when controlled', () => {
    const onChange = jest.fn();
    const api = renderSlider({ value: 40, onChange });
    layout(api);
    act(() => surfaceOf(api).props.onPanResponderGrant(pointer(100)));
    expect(onChange).toHaveBeenCalledWith(50);
    expect(flat(api, 'cs-before').width).toBe('40%');
  });

  it('clamps an out-of-range value', () => {
    const api = renderSlider({ value: 140 });
    expect(flat(api, 'cs-before').width).toBe('100%');
  });

  it('measures from the top when vertical', () => {
    const onChange = jest.fn();
    const api = renderSlider({ orientation: 'vertical', onChange });
    layout(api, 200, 100);
    act(() => surfaceOf(api).props.onPanResponderGrant(pointer(10, 80)));
    expect(onChange).toHaveBeenLastCalledWith(80);
    expect(flat(api, 'cs-before')).toMatchObject({ width: '100%', height: '80%' });
  });

  it('measures from the right edge under RTL', () => {
    const onChange = jest.fn();
    // The provider notes that a native direction change needs a reload.
    const warn = jest.spyOn(console, 'warn').mockImplementation(() => {});
    const api = render(
      <DirectionProvider initialDirection="rtl">
        <CompareSlider testID="cs" before={<Text>B</Text>} after={<Text>A</Text>} onChange={onChange} />
      </DirectionProvider>
    );
    layout(api);
    act(() => surfaceOf(api).props.onPanResponderGrant(pointer(50)));
    expect(onChange).toHaveBeenLastCalledWith(75);
    warn.mockRestore();
  });

  it('ignores gestures while disabled', () => {
    const onChange = jest.fn();
    const api = renderSlider({ disabled: true, onChange });
    layout(api);
    const surface = surfaceOf(api);
    expect(surface.props.onStartShouldSetPanResponder()).toBe(false);
    act(() => surface.props.onPanResponderGrant(pointer(20)));
    expect(onChange).not.toHaveBeenCalled();
  });

  it('is an adjustable control with a percentage value and step actions', () => {
    const onChange = jest.fn();
    const onChangeEnd = jest.fn();
    const api = renderSlider({ step: 5, onChange, onChangeEnd, accessibilityLabel: 'Edit comparison' });
    const handle = api.getByTestId('cs-handle');
    expect(handle.props.accessible).toBe(true);
    expect(handle.props['aria-label'] ?? handle.props.accessibilityLabel).toBe('Edit comparison');
    expect(handle.props['aria-valuetext']).toBe('50%');
    expect(handle.props['aria-valuenow']).toBe(50);

    act(() => handle.props.onAccessibilityAction({ nativeEvent: { actionName: 'increment' } }));
    expect(onChange).toHaveBeenLastCalledWith(55);
    expect(onChangeEnd).toHaveBeenLastCalledWith(55);
    act(() => api.getByTestId('cs-handle').props.onAccessibilityAction({ nativeEvent: { actionName: 'decrement' } }));
    expect(onChange).toHaveBeenLastCalledWith(50);
  });

  it('renders a custom handle from the current state', () => {
    const states: CompareSliderHandleState[] = [];
    const api = renderSlider({
      defaultValue: 30,
      handle: (state) => {
        states.push(state);
        return <Text>{`at ${state.value}`}</Text>;
      },
    });
    expect(api.getByText('at 30')).toBeTruthy();
    layout(api);
    act(() => surfaceOf(api).props.onPanResponderGrant(pointer(100)));
    expect(api.getByText('at 50')).toBeTruthy();
    expect(states[states.length - 1]).toMatchObject({ value: 50, orientation: 'horizontal', dragging: true, disabled: false });
  });

  it('keeps the focusable slider when the handle is hidden', () => {
    const api = renderSlider({ withHandle: false });
    const handle = api.getByTestId('cs-handle');
    expect(handle.children).toHaveLength(0);
    expect(handle.props['aria-valuenow']).toBe(50);
  });
});
