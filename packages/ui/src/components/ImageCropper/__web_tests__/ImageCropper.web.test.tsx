import React from 'react';
import { Image } from 'react-native';
import { act, fireEvent, render as rtlRender, screen } from '@testing-library/react';

import { PlocksProvider } from '../../../core/theme/PlocksProvider';
import { ImageCropper } from '../ImageCropper';
import type { ImageCropperProps, ImageCropperRef } from '../types';

const SRC = 'https://example.com/photo.jpg';
const IMAGE = { width: 400, height: 200 };
const FRAME = 100;

// react-native-web drives `onLayout` from a ResizeObserver and measures with
// offsetWidth / offsetHeight and getBoundingClientRect; jsdom has no layout,
// so every element is given a 100 × 100 box at the page origin.
class ResizeObserverStub {
  private readonly callback: ResizeObserverCallback;
  constructor(callback: ResizeObserverCallback) {
    this.callback = callback;
  }
  observe(target: Element) {
    this.callback([{ target } as ResizeObserverEntry], this as unknown as ResizeObserver);
  }
  unobserve() {}
  disconnect() {}
}
const resizeObserverWindow = window as unknown as { ResizeObserver?: unknown };
const originalResizeObserver = resizeObserverWindow.ResizeObserver;
const originalRect = Element.prototype.getBoundingClientRect;
const originalOffsetWidth = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetWidth');
const originalOffsetHeight = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'offsetHeight');

/** What the offscreen canvas was asked to draw. */
const canvasCalls: Array<[string, ...unknown[]]> = [];
const fakeContext = new Proxy(
  {},
  {
    get: (_target, name: string) => (...args: unknown[]) => {
      canvasCalls.push([name, ...args]);
    },
    set: (_target, name: string, value) => {
      canvasCalls.push([`set ${name}`, value]);
      return true;
    },
  }
);
const originalGetContext = HTMLCanvasElement.prototype.getContext;
const originalToDataURL = HTMLCanvasElement.prototype.toDataURL;
const originalToBlob = HTMLCanvasElement.prototype.toBlob;
const OriginalImage = window.Image;
let loadedImages: Array<{ src: string; crossOrigin: string | null }> = [];
let failImageLoad = false;

beforeAll(() => {
  resizeObserverWindow.ResizeObserver = ResizeObserverStub;
  Element.prototype.getBoundingClientRect = function getBoundingClientRect() {
    return { x: 0, y: 0, top: 0, left: 0, right: FRAME, bottom: FRAME, width: FRAME, height: FRAME, toJSON: () => ({}) } as DOMRect;
  };
  Object.defineProperty(HTMLElement.prototype, 'offsetWidth', { configurable: true, get: () => FRAME });
  Object.defineProperty(HTMLElement.prototype, 'offsetHeight', { configurable: true, get: () => FRAME });
  HTMLCanvasElement.prototype.getContext = (() => fakeContext) as never;
  HTMLCanvasElement.prototype.toDataURL = function toDataURL(type?: string, quality?: unknown) {
    return `data:${type};q=${quality};${this.width}x${this.height}`;
  };
  HTMLCanvasElement.prototype.toBlob = function toBlob(callback: BlobCallback, type?: string) {
    callback(new Blob(['pixels'], { type }));
  };
  // jsdom never loads images: one that reports its load (or failure) at once.
  (window as unknown as { Image: unknown }).Image = class {
    crossOrigin: string | null = null;
    naturalWidth = IMAGE.width;
    naturalHeight = IMAGE.height;
    onload: (() => void) | null = null;
    onerror: (() => void) | null = null;
    private uri = '';
    get src() {
      return this.uri;
    }
    set src(value: string) {
      this.uri = value;
      loadedImages.push({ src: value, crossOrigin: this.crossOrigin });
      Promise.resolve().then(() => (failImageLoad ? this.onerror?.() : this.onload?.()));
    }
  };
});
afterAll(() => {
  resizeObserverWindow.ResizeObserver = originalResizeObserver;
  Element.prototype.getBoundingClientRect = originalRect;
  if (originalOffsetWidth) Object.defineProperty(HTMLElement.prototype, 'offsetWidth', originalOffsetWidth);
  if (originalOffsetHeight) Object.defineProperty(HTMLElement.prototype, 'offsetHeight', originalOffsetHeight);
  HTMLCanvasElement.prototype.getContext = originalGetContext;
  HTMLCanvasElement.prototype.toDataURL = originalToDataURL;
  HTMLCanvasElement.prototype.toBlob = originalToBlob;
  (window as unknown as { Image: unknown }).Image = OriginalImage;
});
beforeEach(() => {
  canvasCalls.length = 0;
  loadedImages = [];
  failImageLoad = false;
});

/** Renders the cropper and waits for react-native-web to report the stage's layout (it measures on a timeout). */
async function setup(props: Partial<ImageCropperProps> = {}) {
  const ref = React.createRef<ImageCropperRef>();
  rtlRender(
    <PlocksProvider>
      <ImageCropper ref={ref} testID="cropper" src={SRC} imageSize={IMAGE} {...props} />
    </PlocksProvider>
  );
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
  return { ref, crop: () => ref.current!.getCrop(), stage: screen.getByTestId('cropper-stage') };
}

/** The first argument of a mock's most recent call. */
const lastCall = (mock: jest.Mock): number => mock.mock.calls[mock.mock.calls.length - 1][0];

function wheel(target: Element, init: WheelEventInit) {
  const event = new WheelEvent('wheel', { bubbles: true, cancelable: true, ...init });
  act(() => {
    target.dispatchEvent(event);
  });
  return event;
}

describe('ImageCropper (react-native-web DOM)', () => {
  it('lays the image out over the measured frame', async () => {
    const { crop } = await setup();
    expect(screen.getByTestId('cropper-image')).toBeTruthy();
    expect(crop()).toEqual({ x: 100, y: 0, width: 200, height: 200, rotation: 0, flipHorizontal: false, flipVertical: false });
  });

  it('measures the image through Image.getSize when no size is given', async () => {
    const getSize = jest.spyOn(Image, 'getSize').mockImplementation(((_uri: string, success: (w: number, h: number) => void) => {
      success(300, 300);
    }) as never);
    const { crop } = await setup({ imageSize: undefined });
    expect(crop()).toMatchObject({ x: 0, y: 0, width: 300, height: 300 });
    getSize.mockRestore();
  });

  it('is a focusable, named region', async () => {
    const { stage } = await setup();
    expect(stage.getAttribute('role')).toBe('application');
    expect(stage.getAttribute('aria-label')).toBe('Image crop area');
    expect(stage.getAttribute('tabindex')).toBe('0');
    // The picture itself is presentation: the region carries the name.
    expect(screen.getByTestId('cropper-image').closest('[aria-hidden="true"]')).not.toBeNull();
  });

  it('zooms toward the pointer with the wheel and stops the page from scrolling', async () => {
    const onZoomChange = jest.fn();
    const { stage, crop } = await setup({ onZoomChange });
    // Pointer on the left edge's middle: that edge of the view stays where it is.
    const before = crop();
    const event = wheel(stage, { deltaY: -100, clientX: 0, clientY: 50 });
    expect(event.defaultPrevented).toBe(true);
    const zoom = lastCall(onZoomChange);
    expect(zoom).toBeCloseTo(Math.exp(0.2));
    const after = crop();
    expect(after.x).toBe(before.x);
    expect(after.width).toBeLessThan(before.width);

    wheel(stage, { deltaY: 100, clientX: 0, clientY: 50 });
    expect(lastCall(onZoomChange)).toBeCloseTo(1);
  });

  it('treats ctrl + wheel (a trackpad pinch) with finer deltas', async () => {
    const onZoomChange = jest.fn();
    const { stage } = await setup({ onZoomChange });
    wheel(stage, { deltaY: -10, ctrlKey: true, clientX: 50, clientY: 50 });
    expect(lastCall(onZoomChange)).toBeCloseTo(Math.exp(0.1));
  });

  it('clamps the wheel zoom to maxZoom', async () => {
    const onZoomChange = jest.fn();
    const { stage } = await setup({ onZoomChange, maxZoom: 1.1 });
    wheel(stage, { deltaY: -100, clientX: 50, clientY: 50 });
    expect(onZoomChange).toHaveBeenLastCalledWith(1.1);
  });

  it('pans with the arrow keys, further with Shift, and never past the image', async () => {
    const { stage, crop } = await setup();
    fireEvent.keyDown(stage, { key: 'ArrowRight' });
    expect(crop()).toMatchObject({ x: 68 }); // 16 px on screen is 32 source px
    fireEvent.keyDown(stage, { key: 'ArrowLeft', shiftKey: true });
    expect(crop()).toMatchObject({ x: 196 });
    fireEvent.keyDown(stage, { key: 'ArrowLeft', shiftKey: true });
    expect(crop()).toMatchObject({ x: 200 });
    // No room vertically at zoom 1.
    fireEvent.keyDown(stage, { key: 'ArrowDown' });
    expect(crop()).toMatchObject({ y: 0 });
  });

  it('zooms with + and -, rotates with R and Shift+R', async () => {
    const onZoomChange = jest.fn();
    const onRotationChange = jest.fn();
    const { stage, crop } = await setup({ onZoomChange, onRotationChange });
    fireEvent.keyDown(stage, { key: '+' });
    expect(lastCall(onZoomChange)).toBeCloseTo(1.1);
    fireEvent.keyDown(stage, { key: '-' });
    expect(lastCall(onZoomChange)).toBeCloseTo(1);

    fireEvent.keyDown(stage, { key: 'r' });
    expect(onRotationChange).toHaveBeenLastCalledWith(90);
    expect(crop()).toMatchObject({ rotation: 90, x: 0, y: 100 });
    fireEvent.keyDown(stage, { key: 'R', shiftKey: true });
    expect(onRotationChange).toHaveBeenLastCalledWith(0);
  });

  it('prevents the default of the keys it handles and leaves the rest', async () => {
    const { stage } = await setup();
    expect(fireEvent.keyDown(stage, { key: 'ArrowUp' })).toBe(false);
    expect(fireEvent.keyDown(stage, { key: 'Tab' })).toBe(true);
    expect(fireEvent.keyDown(stage, { key: 'r', metaKey: true })).toBe(true); // ⌘R reloads
  });

  it('shows the grid for a moment after a key or wheel step', async () => {
    const { stage } = await setup({ withGrid: true });
    jest.useFakeTimers();
    try {
      expect(screen.queryByTestId('cropper-grid')).toBeNull();
      fireEvent.keyDown(stage, { key: 'ArrowRight' });
      expect(screen.getByTestId('cropper-grid')).toBeTruthy();
      act(() => {
        jest.advanceTimersByTime(700);
      });
      expect(screen.queryByTestId('cropper-grid')).toBeNull();
    } finally {
      jest.useRealTimers();
    }
  });

  it('labels the toolbar buttons and the zoom slider', async () => {
    const onRotationChange = jest.fn();
    await setup({ withControls: true, onRotationChange });
    expect(screen.getByTestId('cropper-controls').getAttribute('role')).toBe('toolbar');
    for (const name of ['Rotate left', 'Rotate right', 'Flip horizontally', 'Flip vertically', 'Reset']) {
      expect(screen.getByRole('button', { name })).toBeTruthy();
    }
    expect(screen.getByRole('slider', { name: 'Zoom' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Rotate left' }));
    expect(onRotationChange).toHaveBeenLastCalledWith(270);
  });

  it('ignores keys and the wheel, and leaves the tab order, when disabled', async () => {
    const onZoomChange = jest.fn();
    const { stage, crop } = await setup({ disabled: true, onZoomChange });
    expect(stage.getAttribute('tabindex')).toBeNull();
    fireEvent.keyDown(stage, { key: 'ArrowRight' });
    const event = wheel(stage, { deltaY: -100 });
    expect(event.defaultPrevented).toBe(false);
    expect(onZoomChange).not.toHaveBeenCalled();
    expect(crop()).toMatchObject({ x: 100 });
  });

  describe('exporting', () => {
    it('draws the crop on a canvas: flipped, rotated, then cut', async () => {
      const { ref } = await setup({ defaultRotation: 90, defaultFlip: { horizontal: true }, crossOrigin: 'anonymous' });
      const url = await ref.current!.toDataURL({ type: 'image/jpeg', quality: 0.8, width: 100 });
      // (react-native-web's own <Image> loads the picture too; the export's load is the last one.)
      expect(loadedImages[loadedImages.length - 1]).toEqual({ src: SRC, crossOrigin: 'anonymous' });
      // The 200 × 200 crop, scaled to the requested 100 px.
      expect(url).toBe('data:image/jpeg;q=0.8;100x100');
      const drawing = canvasCalls.filter(([name]) => ['scale', 'translate', 'rotate', 'drawImage'].includes(name));
      expect(drawing.map(([name]) => name)).toEqual(['scale', 'translate', 'rotate', 'scale', 'drawImage']);
      expect(drawing[0]).toEqual(['scale', 0.5, 0.5]);
      // Rotated bounds are 200 × 400 and the crop starts at (0, 100).
      expect(drawing[1]).toEqual(['translate', 100, 100]);
      expect(drawing[2][1]).toBeCloseTo(Math.PI / 2);
      expect(drawing[3]).toEqual(['scale', -1, 1]);
      expect(drawing[4].slice(2)).toEqual([-200, -100, 400, 200]);
    });

    it('exports at the crop’s source size by default, as PNG', async () => {
      const { ref } = await setup();
      expect(await ref.current!.toDataURL()).toBe('data:image/png;q=0.92;200x200');
      expect(canvasCalls.some(([name]) => name === 'clip')).toBe(false);
    });

    it('clips to the circle on request', async () => {
      const { ref } = await setup({ shape: 'circle' });
      await ref.current!.toDataURL({ clipToShape: true });
      expect(canvasCalls.find(([name]) => name === 'ellipse')).toEqual(['ellipse', 100, 100, 100, 100, 0, 0, Math.PI * 2]);
      expect(canvasCalls.some(([name]) => name === 'clip')).toBe(true);
    });

    it('resolves a Blob and a file', async () => {
      const { ref } = await setup();
      const blob = await ref.current!.toBlob({ type: 'image/webp' });
      expect(blob.type).toBe('image/webp');
      expect(await ref.current!.toFile()).toEqual({ uri: 'data:image/png;q=0.92;200x200', width: 200, height: 200 });
    });

    it('rejects when the image cannot be loaded', async () => {
      const { ref } = await setup();
      failImageLoad = true;
      await expect(ref.current!.toDataURL()).rejects.toThrow(/could not load/);
    });
  });
});
