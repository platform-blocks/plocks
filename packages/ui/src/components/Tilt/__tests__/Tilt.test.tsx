import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';

import { ReducedMotionProvider } from '../../../core/motion';
import { Tilt } from '../Tilt';

const RECT = { x: 0, y: 0, width: 200, height: 100 };

/** Gives the hit area a measurable frame, which the test renderer has none of. */
function measurable(node: View | null) {
  if (!node) return;
  (node as unknown as { measureInWindow: unknown }).measureInWindow = (
    callback: (x: number, y: number, width: number, height: number) => void
  ) => callback(RECT.x, RECT.y, RECT.width, RECT.height);
}

const touch = (target: Parameters<typeof fireEvent>[0], type: string, pageX = 0, pageY = 0) =>
  fireEvent(target, type, { nativeEvent: { pageX, pageY } });

type Transform = Array<Record<string, unknown>>;
const transformOf = (node: { props: { style?: unknown } }): Transform =>
  (StyleSheet.flatten(node.props.style as never) as { transform?: Transform } | undefined)?.transform ?? [];
const entry = (transform: Transform, key: string) => transform.find((item) => key in item)?.[key];

describe('Tilt', () => {
  it('renders its children flat at rest', () => {
    const api = render(<Tilt testID="tilt"><Text>Card</Text></Tilt>);
    expect(api.getByText('Card')).toBeTruthy();
    const transform = transformOf(api.getByTestId('tilt-surface'));
    expect(entry(transform, 'perspective')).toBe(800);
    expect(entry(transform, 'rotateX')).toBe('0deg');
    expect(entry(transform, 'rotateY')).toBe('0deg');
    expect(entry(transform, 'scale')).toBe(1);
  });

  it('rotates toward the touch by up to maxRotate and reports the position', () => {
    const onTiltChange = jest.fn();
    const api = render(
      <Tilt ref={measurable} testID="tilt" maxRotate={20} perspective={500} onTiltChange={onTiltChange}><Text>Card</Text></Tilt>
    );
    touch(api.getByTestId('tilt'), 'touchStart', 200, 0); // top-right corner
    let transform = transformOf(api.getByTestId('tilt-surface'));
    expect(entry(transform, 'perspective')).toBe(500);
    expect(entry(transform, 'rotateY')).toBe('20deg');
    expect(entry(transform, 'rotateX')).toBe('20deg');
    expect(onTiltChange).toHaveBeenLastCalledWith({ roll: 1, tilt: -1 });

    touch(api.getByTestId('tilt'), 'touchMove', 50, 75);
    transform = transformOf(api.getByTestId('tilt-surface'));
    expect(entry(transform, 'rotateY')).toBe('-10deg');
    expect(entry(transform, 'rotateX')).toBe('-10deg');

    touch(api.getByTestId('tilt'), 'touchEnd');
    transform = transformOf(api.getByTestId('tilt-surface'));
    expect(entry(transform, 'rotateY')).toBe('0deg');
    expect(onTiltChange).toHaveBeenLastCalledWith({ roll: 0, tilt: 0 });
  });

  it('scales the surface while it is touched', () => {
    const api = render(<Tilt ref={measurable} testID="tilt" scale={1.1}><Text>Card</Text></Tilt>);
    touch(api.getByTestId('tilt'), 'touchStart', 100, 50);
    expect(entry(transformOf(api.getByTestId('tilt-surface')), 'scale')).toBeCloseTo(1.1);
    touch(api.getByTestId('tilt'), 'touchEnd');
    expect(entry(transformOf(api.getByTestId('tilt-surface')), 'scale')).toBe(1);
  });

  it('keeps the tilt on release with reset off', () => {
    const api = render(<Tilt ref={measurable} testID="tilt" reset={false}><Text>Card</Text></Tilt>);
    touch(api.getByTestId('tilt'), 'touchStart', 200, 50);
    touch(api.getByTestId('tilt'), 'touchEnd');
    expect(entry(transformOf(api.getByTestId('tilt-surface')), 'rotateY')).toBe('15deg');
  });

  it('applies radius and clips to it', () => {
    const api = render(<Tilt testID="tilt" radius={12}><Text>Card</Text></Tilt>);
    const style = StyleSheet.flatten(api.getByTestId('tilt-surface').props.style);
    expect(style.borderRadius).toBe(12);
    expect(style.overflow).toBe('hidden');
  });

  it('renders a glare, hidden from assistive technology, that brightens with the tilt', () => {
    const api = render(<Tilt ref={measurable} testID="tilt" withGlare glareOpacity={0.5}><Text>Card</Text></Tilt>);
    expect(api.queryByTestId('tilt-glare', { includeHiddenElements: true })).toBeNull(); // not measured yet
    fireEvent(api.getByTestId('tilt-surface'), 'layout', { nativeEvent: { layout: { x: 0, y: 0, width: 200, height: 100 } } });
    const glare = () => api.getByTestId('tilt-glare', { includeHiddenElements: true });
    expect(StyleSheet.flatten(glare().props.style).opacity).toBe(0);
    expect(api.queryByTestId('tilt-glare')).toBeNull();

    touch(api.getByTestId('tilt'), 'touchStart', 200, 50); // right edge, centre height
    const style = StyleSheet.flatten(glare().props.style);
    expect(style.opacity).toBeCloseTo(0.5);
    expect(entry(style.transform as Transform, 'rotate')).toBe('90deg');
    // Larger than the surface, so its edges never show while it turns.
    expect(style.width).toBeGreaterThan(200);
  });

  it('moves layers by depth and shift', () => {
    const api = render(
      <Tilt ref={measurable} testID="tilt" maxRotate={30}>
        <Tilt.Layer testID="deep" depth={100}><Text>Deep</Text></Tilt.Layer>
        <Tilt.Layer testID="shifted" shift={{ x: 10, y: -4 }}><Text>Shifted</Text></Tilt.Layer>
      </Tilt>
    );
    touch(api.getByTestId('tilt'), 'touchStart', 200, 100); // bottom-right corner
    const deep = transformOf(api.getByTestId('deep'));
    expect(entry(deep, 'translateX')).toBeCloseTo(50); // 100 × sin(30°)
    expect(entry(deep, 'translateY')).toBeCloseTo(50);
    const shifted = transformOf(api.getByTestId('shifted'));
    expect(entry(shifted, 'translateX')).toBeCloseTo(10);
    expect(entry(shifted, 'translateY')).toBeCloseTo(-4);
  });

  it('renders a layer outside a Tilt as a plain view', () => {
    const api = render(<Tilt.Layer testID="layer" depth={50}><Text>Alone</Text></Tilt.Layer>);
    expect(api.getByText('Alone')).toBeTruthy();
    expect(transformOf(api.getByTestId('layer'))).toEqual([]);
  });

  it.each([
    ['disabled', (ui: React.ReactElement) => ui, { disabled: true }],
    ['reduced motion', (ui: React.ReactElement) => <ReducedMotionProvider reducedMotion>{ui}</ReducedMotionProvider>, {}],
  ])('renders static with %s', (_name, wrap, props) => {
    const onTiltChange = jest.fn();
    const api = render(
      wrap(
        <Tilt ref={measurable} testID="tilt" withGlare scale={1.2} onTiltChange={onTiltChange} {...props}>
          <Tilt.Layer testID="layer" depth={80}><Text>Card</Text></Tilt.Layer>
        </Tilt>
      )
    );
    touch(api.getByTestId('tilt'), 'touchStart', 200, 0);
    touch(api.getByTestId('tilt'), 'touchMove', 150, 10);
    expect(api.getByText('Card')).toBeTruthy();
    expect(transformOf(api.getByTestId('tilt-surface'))).toEqual([]);
    expect(transformOf(api.getByTestId('layer'))).toEqual([]);
    expect(api.queryByTestId('tilt-glare', { includeHiddenElements: true })).toBeNull();
    expect(onTiltChange).not.toHaveBeenCalled();
  });

  it('forwards its ref to the hit area', () => {
    const ref = React.createRef<View>();
    render(<Tilt ref={ref}><Text>Card</Text></Tilt>);
    expect(ref.current).toBeTruthy();
  });
});
