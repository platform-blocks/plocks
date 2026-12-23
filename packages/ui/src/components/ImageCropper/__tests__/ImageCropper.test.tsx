import React from 'react';
import { Image, StyleSheet } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { resetOptionalModuleCache } from '../../../utils/optionalModule';
import { ImageCropper } from '../ImageCropper';
import type { CropRect, ImageCropperProps, ImageCropperRef } from '../types';

const SRC = 'https://example.com/photo.jpg';
const IMAGE = { width: 400, height: 200 };

let timestamp = 0;

/** A responder event with the given touches, as PanResponder reads it. */
function touchEvent(points: { x: number; y: number }[], start: { x: number; y: number }) {
  timestamp += 1;
  const current = points[0] ?? start;
  return {
    nativeEvent: { touches: points.map(({ x, y }) => ({ pageX: x, pageY: y })), pageX: current.x, pageY: current.y },
    touchHistory: {
      numberActiveTouches: points.length,
      indexOfSingleActiveTouch: 0,
      mostRecentTimeStamp: timestamp,
      touchBank: [
        {
          touchActive: points.length > 0,
          startPageX: start.x,
          startPageY: start.y,
          startTimeStamp: 0,
          currentPageX: current.x,
          currentPageY: current.y,
          currentTimeStamp: timestamp,
          previousPageX: start.x,
          previousPageY: start.y,
          previousTimeStamp: timestamp - 1,
        },
      ],
    },
  };
}

const stage = () => screen.getByTestId('cropper-stage');

/** Drives the stage's pan responder: grant, one move per step, then (unless held) release. */
function drag(steps: { x: number; y: number }[][], { release = true } = {}) {
  const start = steps[0][0];
  act(() => {
    stage().props.onResponderGrant(touchEvent(steps[0], start));
  });
  for (const step of steps.slice(1)) {
    act(() => {
      stage().props.onResponderMove(touchEvent(step, start));
    });
  }
  if (release) releaseTouch(steps[steps.length - 1][0]);
}

function releaseTouch(at = { x: 0, y: 0 }) {
  act(() => {
    stage().props.onResponderRelease(touchEvent([], at));
  });
}

/**
 * Reports the stage's layout. Called directly: `fireEvent` skips an element
 * whose responder currently declines touches (no image yet, or disabled).
 */
function layout(frame = { width: 100, height: 100 }) {
  act(() => {
    stage().props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, ...frame } } });
  });
}

/** Renders the cropper and lays its stage out at 100 × 100 (or `frame`). */
function setup(props: Partial<ImageCropperProps> = {}, frame = { width: 100, height: 100 }) {
  const ref = React.createRef<ImageCropperRef>();
  const api = render(<ImageCropper ref={ref} testID="cropper" src={SRC} imageSize={IMAGE} {...props} />);
  layout(frame);
  return { api, ref, crop: () => ref.current!.getCrop() };
}

const imageStyle = () => StyleSheet.flatten(screen.getByTestId('cropper-image', { includeHiddenElements: true }).props.style);
const transformEntry = (key: string) =>
  (imageStyle().transform as unknown as Array<Record<string, unknown>>).find((item) => key in item)?.[key];

describe('ImageCropper', () => {
  beforeEach(() => resetOptionalModuleCache());

  it('covers the frame with the image, centred', () => {
    const { crop } = setup();
    expect(imageStyle()).toMatchObject({ width: 200, height: 100, left: -50, top: 0 });
    expect(transformEntry('scale')).toBe(1);
    expect(transformEntry('rotate')).toBe('0deg');
    expect(crop()).toEqual({ x: 100, y: 0, width: 200, height: 200, rotation: 0, flipHorizontal: false, flipVertical: false });
  });

  it('reports the initial crop once the image and frame are known', () => {
    const onCropChange = jest.fn();
    setup({ onCropChange });
    expect(onCropChange).toHaveBeenCalledTimes(1);
    expect(onCropChange).toHaveBeenLastCalledWith(expect.objectContaining({ x: 100, y: 0, width: 200, height: 200 }));
  });

  it('measures the image when no size is given, and reports a failure', () => {
    const getSize = jest.spyOn(Image, 'getSize').mockImplementation(((_uri: string, success: (w: number, h: number) => void) => {
      success(400, 200);
    }) as never);
    const { crop } = setup({ imageSize: undefined });
    expect(getSize).toHaveBeenCalledWith(SRC, expect.any(Function), expect.any(Function));
    expect(crop()).toMatchObject({ x: 100, width: 200 });

    getSize.mockImplementation(((_uri: string, _success: unknown, failure: (error: unknown) => void) => {
      failure(new Error('404'));
    }) as never);
    const onError = jest.fn();
    render(<ImageCropper src="https://example.com/missing.jpg" onError={onError} />);
    expect(onError).toHaveBeenCalledWith(expect.objectContaining({ message: '404' }));
    getSize.mockRestore();
  });

  it('measures a source without a uri by loading it once, unseen', () => {
    const resolveAssetSource = jest.spyOn(Image, 'resolveAssetSource').mockReturnValue(null as never);
    const onCropChange = jest.fn();
    const { crop } = setup({ src: 7, imageSize: undefined, onCropChange });
    expect(crop()).toMatchObject({ width: 0, height: 0 });
    const probe = screen.getByTestId('cropper-probe', { includeHiddenElements: true });
    fireEvent(probe, 'load', { nativeEvent: { source: { width: 400, height: 200, uri: 'asset:/photo.png' } } });
    expect(screen.queryByTestId('cropper-probe', { includeHiddenElements: true })).toBeNull();
    expect(crop()).toMatchObject({ x: 100, y: 0, width: 200, height: 200 });
    expect(onCropChange).toHaveBeenCalledTimes(1);
    resolveAssetSource.mockRestore();
  });

  it('renders nothing to crop, and an empty rectangle, before the image is measured', () => {
    const getSize = jest.spyOn(Image, 'getSize').mockImplementation((() => {}) as never);
    const { crop } = setup({ imageSize: undefined });
    expect(screen.queryByTestId('cropper-image', { includeHiddenElements: true })).toBeNull();
    expect(crop()).toMatchObject({ width: 0, height: 0 });
    expect(stage().props.onStartShouldSetResponder(touchEvent([{ x: 0, y: 0 }], { x: 0, y: 0 }))).toBe(false);
    getSize.mockRestore();
  });

  describe('panning', () => {
    it('moves the crop against the drag and reports it when the drag ends', () => {
      const onCropChange = jest.fn();
      const { crop } = setup({ onCropChange });
      onCropChange.mockClear();

      drag([[{ x: 50, y: 50 }], [{ x: 65, y: 50 }], [{ x: 80, y: 60 }]], { release: false });
      expect(transformEntry('translateX')).toBe(30);
      expect(transformEntry('translateY')).toBe(0); // no room vertically
      expect(crop()).toMatchObject({ x: 40, y: 0 }); // 30 px on screen is 60 source px
      expect(onCropChange).not.toHaveBeenCalled();

      releaseTouch();
      expect(onCropChange).toHaveBeenCalledTimes(1);
      expect(onCropChange).toHaveBeenLastCalledWith(expect.objectContaining({ x: 40, y: 0 }));
    });

    it('never shows empty space, however far the drag goes', () => {
      const { crop } = setup();
      drag([[{ x: 50, y: 50 }], [{ x: 900, y: 900 }]]);
      expect(transformEntry('translateX')).toBe(50);
      expect(crop()).toMatchObject({ x: 0, y: 0, width: 200, height: 200 });
      drag([[{ x: 50, y: 50 }], [{ x: -900, y: -900 }]]);
      expect(crop()).toMatchObject({ x: 200, y: 0 });
    });

    it('continues from where the last drag left the image', () => {
      const { crop } = setup();
      drag([[{ x: 50, y: 50 }], [{ x: 60, y: 50 }]]);
      drag([[{ x: 10, y: 10 }], [{ x: 20, y: 10 }]]);
      expect(crop()).toMatchObject({ x: 60 });
    });
  });

  describe('zooming', () => {
    const pinchOut = [[{ x: 30, y: 50 }, { x: 70, y: 50 }], [{ x: 10, y: 50 }, { x: 90, y: 50 }]];

    it('pinches about the fingers’ midpoint', () => {
      const onZoomChange = jest.fn();
      const { crop } = setup({ onZoomChange });
      drag(pinchOut);
      expect(onZoomChange).toHaveBeenLastCalledWith(2);
      expect(transformEntry('scale')).toBe(2);
      expect(crop()).toEqual(expect.objectContaining({ x: 150, y: 50, width: 100, height: 100 }));
    });

    it('keeps the image point under an off-centre pinch in place', () => {
      const { crop } = setup();
      // Midpoint 25 px left of the centre: that point of the image stays under the fingers.
      drag([[{ x: 15, y: 50 }, { x: 35, y: 50 }], [{ x: 5, y: 50 }, { x: 45, y: 50 }]]);
      expect(transformEntry('translateX')).toBe(25);
      // Source x = 150 was under the fingers before (25 px left of centre at 0.5 px/px) and still is.
      expect(crop()).toMatchObject({ x: 125, width: 100 });
    });

    it('stays within minZoom and maxZoom', () => {
      const onZoomChange = jest.fn();
      setup({ onZoomChange, maxZoom: 3 });
      drag([[{ x: 45, y: 50 }, { x: 55, y: 50 }], [{ x: 0, y: 50 }, { x: 100, y: 50 }]]);
      expect(onZoomChange).toHaveBeenLastCalledWith(3);
      drag([[{ x: 0, y: 50 }, { x: 100, y: 50 }], [{ x: 49, y: 50 }, { x: 51, y: 50 }]]);
      expect(onZoomChange).toHaveBeenLastCalledWith(1);
      expect(transformEntry('scale')).toBe(1);
    });

    it('starts at defaultZoom', () => {
      const { crop } = setup({ defaultZoom: 2 });
      expect(transformEntry('scale')).toBe(2);
      expect(crop()).toMatchObject({ width: 100, height: 100 });
    });

    it('is controlled by zoom: a pinch only asks', () => {
      const onZoomChange = jest.fn();
      const { api, ref, crop } = setup({ zoom: 2, onZoomChange });
      drag([[{ x: 30, y: 50 }, { x: 70, y: 50 }], [{ x: 20, y: 50 }, { x: 80, y: 50 }]]);
      expect(onZoomChange).toHaveBeenLastCalledWith(3);
      expect(transformEntry('scale')).toBe(2);

      api.rerender(<ImageCropper ref={ref} testID="cropper" src={SRC} imageSize={IMAGE} zoom={4} onZoomChange={onZoomChange} />);
      expect(transformEntry('scale')).toBe(4);
      expect(crop()).toMatchObject({ width: 50, height: 50 });
    });

    it('keeps the same centre when the zoom prop changes', () => {
      const ref = React.createRef<ImageCropperRef>();
      const ui = (zoom: number) => <ImageCropper ref={ref} testID="cropper" src={SRC} imageSize={IMAGE} zoom={zoom} />;
      const api = render(ui(2));
      layout();
      drag([[{ x: 50, y: 50 }], [{ x: 90, y: 50 }]]); // crop x: 150 → 110, centre 160
      expect(ref.current!.getCrop()).toMatchObject({ x: 110, width: 100 });
      api.rerender(ui(4));
      expect(ref.current!.getCrop()).toMatchObject({ x: 135, width: 50 }); // still centred on 160
    });

    it('zooms from the screen reader’s increment and decrement actions', () => {
      const onZoomChange = jest.fn();
      setup({ onZoomChange });
      act(() => stage().props.onAccessibilityAction({ nativeEvent: { actionName: 'increment' } }));
      expect(onZoomChange).toHaveBeenLastCalledWith(expect.closeTo(1.1));
      act(() => stage().props.onAccessibilityAction({ nativeEvent: { actionName: 'decrement' } }));
      expect(onZoomChange).toHaveBeenLastCalledWith(1);
    });
  });

  describe('controls', () => {
    it('are not rendered by default', () => {
      setup();
      expect(screen.queryByLabelText('Rotate right')).toBeNull();
    });

    it('rotate in 90° steps, expressing the crop in the rotated image', () => {
      const onRotationChange = jest.fn();
      const { crop } = setup({ withControls: true, onRotationChange });
      fireEvent.press(screen.getByLabelText('Rotate right'));
      expect(onRotationChange).toHaveBeenLastCalledWith(90);
      expect(transformEntry('rotate')).toBe('90deg');
      expect(crop()).toMatchObject({ x: 0, y: 100, width: 200, height: 200, rotation: 90 });

      fireEvent.press(screen.getByLabelText('Rotate left'));
      fireEvent.press(screen.getByLabelText('Rotate left'));
      expect(onRotationChange).toHaveBeenLastCalledWith(270);
      expect(crop()).toMatchObject({ rotation: 270 });
    });

    it('keep the frame covered after rotating a panned image', () => {
      const { crop } = setup({ withControls: true });
      drag([[{ x: 50, y: 50 }], [{ x: 100, y: 50 }]]); // hard against the left edge
      fireEvent.press(screen.getByLabelText('Rotate right'));
      // The left edge of the source is now the top of the rotated image.
      expect(crop()).toMatchObject({ x: 0, y: 0, width: 200, height: 200, rotation: 90 });
      expect(transformEntry('translateX')).toBe(0);
      expect(transformEntry('translateY')).toBe(50);
    });

    it('flip, keeping the same part of the image in the frame', () => {
      const onFlipChange = jest.fn();
      const { crop } = setup({ withControls: true, onFlipChange });
      drag([[{ x: 50, y: 50 }], [{ x: 80, y: 50 }]]);
      expect(crop()).toMatchObject({ x: 40 });

      fireEvent.press(screen.getByLabelText('Flip horizontally'));
      expect(onFlipChange).toHaveBeenLastCalledWith({ horizontal: true, vertical: false });
      expect(transformEntry('scaleX')).toBe(-1);
      // Mirrored, the same pixels sit at the other side of the flipped image.
      expect(crop()).toMatchObject({ x: 160, flipHorizontal: true, flipVertical: false });

      fireEvent.press(screen.getByLabelText('Flip vertically'));
      expect(onFlipChange).toHaveBeenLastCalledWith({ horizontal: true, vertical: true });
      expect(transformEntry('scaleY')).toBe(-1);
    });

    it('zoom with the slider and reset everything', () => {
      const onCropChange = jest.fn();
      const { crop, ref } = setup({ withControls: true, onCropChange });
      expect(screen.getByLabelText('Zoom')).toBeTruthy();
      drag([[{ x: 30, y: 50 }, { x: 70, y: 50 }], [{ x: 10, y: 50 }, { x: 90, y: 50 }]]);
      fireEvent.press(screen.getByLabelText('Rotate right'));
      fireEvent.press(screen.getByLabelText('Flip vertically'));
      expect(crop()).toMatchObject({ rotation: 90, flipVertical: true, width: 100 });

      fireEvent.press(screen.getByLabelText('Reset'));
      const initial: CropRect = { x: 100, y: 0, width: 200, height: 200, rotation: 0, flipHorizontal: false, flipVertical: false };
      expect(crop()).toEqual(initial);
      expect(onCropChange).toHaveBeenLastCalledWith(initial);

      drag([[{ x: 50, y: 50 }], [{ x: 70, y: 50 }]]);
      act(() => ref.current!.reset());
      expect(crop()).toEqual(initial);
    });

    it('use the given labels', () => {
      setup({ withControls: true, labels: { rotateLeft: 'Links drehen', cropArea: 'Zuschneidebereich' } });
      expect(screen.getByLabelText('Links drehen')).toBeTruthy();
      expect(screen.getByLabelText('Zuschneidebereich')).toBeTruthy();
      expect(screen.getByLabelText('Rotate right')).toBeTruthy(); // the rest keep their defaults
    });
  });

  it('is controlled by rotation and flip', () => {
    const onRotationChange = jest.fn();
    const { crop } = setup({ rotation: 180, flip: { vertical: true }, withControls: true, onRotationChange });
    expect(crop()).toMatchObject({ rotation: 180, flipVertical: true });
    fireEvent.press(screen.getByLabelText('Rotate right'));
    expect(onRotationChange).toHaveBeenLastCalledWith(270);
    expect(crop()).toMatchObject({ rotation: 180 });
  });

  it('covers the frame at an arbitrary rotation', () => {
    const { crop } = setup({ rotation: 30 });
    // A 100 × 100 frame turned 30° spans 136.6 px across the image's short side.
    expect(imageStyle().height).toBeCloseTo(100 * (Math.cos(Math.PI / 6) + Math.sin(Math.PI / 6)));
    drag([[{ x: 50, y: 50 }], [{ x: 500, y: 500 }]]);
    const rect = crop();
    expect(rect.x).toBeGreaterThanOrEqual(0);
    expect(rect.y).toBeGreaterThanOrEqual(0);
    expect(rect.rotation).toBe(30);
  });

  it('uses the aspect ratio for the frame, and a square for a circle', () => {
    setup({ aspectRatio: 16 / 9 });
    expect(StyleSheet.flatten(stage().props.style).aspectRatio).toBeCloseTo(16 / 9);
    expect(screen.queryByTestId('cropper-mask')).toBeNull();
    screen.unmount();

    setup({ aspectRatio: 2, shape: 'circle' });
    expect(StyleSheet.flatten(stage().props.style).aspectRatio).toBe(1);
    const mask = StyleSheet.flatten(screen.getByTestId('cropper-mask').props.style);
    // The ring's hole is the 100 px circle.
    expect(mask.width - 2 * mask.borderWidth).toBe(100);
    expect(mask.borderRadius).toBe(mask.width / 2);
  });

  it('shows the grid only while the image is being moved', () => {
    setup({ withGrid: true });
    expect(screen.queryByTestId('cropper-grid', { includeHiddenElements: true })).toBeNull();
    drag([[{ x: 50, y: 50 }], [{ x: 60, y: 50 }]], { release: false });
    expect(screen.getByTestId('cropper-grid', { includeHiddenElements: true })).toBeTruthy();
    releaseTouch();
    expect(screen.queryByTestId('cropper-grid', { includeHiddenElements: true })).toBeNull();
  });

  it('ignores gestures and disables the toolbar when disabled', () => {
    const { crop } = setup({ disabled: true, withControls: true });
    expect(stage().props.onStartShouldSetResponder(touchEvent([{ x: 0, y: 0 }], { x: 0, y: 0 }))).toBe(false);
    expect(stage().props.onMoveShouldSetResponder(touchEvent([{ x: 0, y: 0 }], { x: 0, y: 0 }))).toBe(false);
    fireEvent.press(screen.getByLabelText('Rotate right'));
    expect(crop()).toMatchObject({ rotation: 0 });
  });

  it('names the crop area for screen readers', () => {
    setup();
    expect(screen.getByLabelText('Image crop area')).toBeTruthy();
  });

  describe('exporting on native', () => {
    it('rejects toDataURL and toBlob, pointing at the alternatives', async () => {
      const { ref } = setup();
      await expect(ref.current!.toDataURL()).rejects.toThrow(/only work on web.*expo-image-manipulator/s);
      await expect(ref.current!.toBlob()).rejects.toThrow(/getCrop\(\)/);
    });

    it('rejects toFile when expo-image-manipulator is not installed', async () => {
      const { ref } = setup();
      await expect(ref.current!.toFile()).rejects.toThrow(/npx expo install expo-image-manipulator/);
    });
  });
});
