import {
  clampOffset,
  clampZoom,
  coverScale,
  flipOffset,
  getCropRect,
  normalizeRotation,
  rebaseOffset,
  rotatedBounds,
  rotateOffset,
  rotatePoint,
  rotationVector,
  sameCrop,
  totalScale,
  zoomAround,
  type CropPoint,
  type CropSize,
  type CropState,
} from '../geometry';

const IMAGE: CropSize = { width: 400, height: 200 }; // landscape, 2:1
const FRAME: CropSize = { width: 100, height: 100 };
const state = (overrides: Partial<CropState> = {}): CropState => ({
  image: IMAGE,
  frame: FRAME,
  offset: { x: 0, y: 0 },
  zoom: 1,
  rotation: 0,
  ...overrides,
});

/**
 * Brute force check: every corner of the frame, mapped into the image's own
 * axes, lies within the image.
 */
function frameIsCovered(s: CropState, offset: CropPoint, tolerance = 1e-6): boolean {
  const scale = totalScale(s);
  const halfW = (s.image.width * scale) / 2 + tolerance;
  const halfH = (s.image.height * scale) / 2 + tolerance;
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([sx, sy]) => {
    const corner = { x: (sx * s.frame.width) / 2 - offset.x, y: (sy * s.frame.height) / 2 - offset.y };
    const local = rotatePoint(corner, -s.rotation);
    return Math.abs(local.x) <= halfW && Math.abs(local.y) <= halfH;
  });
}

describe('normalizeRotation / rotationVector / rotatePoint', () => {
  it('wraps degrees into [0, 360)', () => {
    expect(normalizeRotation(0)).toBe(0);
    expect(normalizeRotation(360)).toBe(0);
    expect(normalizeRotation(-90)).toBe(270);
    expect(normalizeRotation(450)).toBe(90);
    expect(normalizeRotation(NaN)).toBe(0);
    expect(Object.is(normalizeRotation(-360), 0)).toBe(true);
  });

  it('is exact at quarter turns', () => {
    expect(rotationVector(90)).toEqual({ cos: 0, sin: 1 });
    expect(rotationVector(180)).toEqual({ cos: -1, sin: 0 });
    expect(rotationVector(-90)).toEqual({ cos: 0, sin: -1 });
    expect(rotationVector(45).cos).toBeCloseTo(Math.SQRT1_2);
  });

  it('rotates clockwise in screen coordinates', () => {
    expect(rotatePoint({ x: 1, y: 0 }, 90)).toEqual({ x: 0, y: 1 }); // right → down
    expect(rotatePoint({ x: 0, y: 1 }, 90)).toEqual({ x: -1, y: 0 }); // down → left
    expect(rotatePoint({ x: 3, y: 4 }, 180)).toEqual({ x: -3, y: -4 });
    const back = rotatePoint(rotatePoint({ x: 3, y: 4 }, 37), -37);
    expect(back.x).toBeCloseTo(3);
    expect(back.y).toBeCloseTo(4);
  });
});

describe('rotatedBounds', () => {
  it('swaps the sides at 90° and 270°, keeps them at 0° and 180°', () => {
    expect(rotatedBounds(IMAGE, 0)).toEqual({ width: 400, height: 200 });
    expect(rotatedBounds(IMAGE, 90)).toEqual({ width: 200, height: 400 });
    expect(rotatedBounds(IMAGE, 180)).toEqual({ width: 400, height: 200 });
    expect(rotatedBounds(IMAGE, 270)).toEqual({ width: 200, height: 400 });
  });

  it('grows to the bounding box at other angles', () => {
    const bounds = rotatedBounds({ width: 100, height: 100 }, 45);
    expect(bounds.width).toBeCloseTo(100 * Math.SQRT2);
    expect(bounds.height).toBeCloseTo(100 * Math.SQRT2);
  });
});

describe('clampZoom', () => {
  it('keeps zoom within the range', () => {
    expect(clampZoom(0.5, 1, 4)).toBe(1);
    expect(clampZoom(9, 1, 4)).toBe(4);
    expect(clampZoom(2.5, 1, 4)).toBe(2.5);
    expect(clampZoom(NaN, 1, 4)).toBe(1);
  });

  it('survives a bad range', () => {
    expect(clampZoom(2, 3, 2)).toBe(3); // max below min: min wins
    expect(clampZoom(2, NaN, NaN)).toBe(1);
  });
});

describe('coverScale', () => {
  it('covers the frame with the short side', () => {
    expect(coverScale(IMAGE, FRAME, 0)).toBe(0.5); // 200px tall → 100
    expect(coverScale({ width: 200, height: 400 }, FRAME, 0)).toBe(0.5);
    expect(coverScale(IMAGE, { width: 300, height: 100 }, 0)).toBe(0.75); // width-bound
  });

  it('uses the swapped sides at 90°', () => {
    const wide = { width: 300, height: 100 };
    // Rotated, the image is 200 × 400; the 300 px frame width needs 300 / 200.
    expect(coverScale(IMAGE, wide, 90)).toBe(1.5);
    expect(coverScale(IMAGE, wide, 270)).toBe(1.5);
    expect(coverScale(IMAGE, wide, 180)).toBe(0.75);
  });

  it('needs more scale at an angle, and is enough to cover', () => {
    const scale = coverScale(IMAGE, FRAME, 45);
    expect(scale).toBeGreaterThan(coverScale(IMAGE, FRAME, 0));
    expect(scale).toBeCloseTo((100 * Math.SQRT2) / 200);
    expect(frameIsCovered(state({ rotation: 45 }), { x: 0, y: 0 })).toBe(true);
    // And not more than enough: 1% less no longer covers.
    expect(frameIsCovered(state({ rotation: 45, zoom: 0.99 }), { x: 0, y: 0 })).toBe(false);
  });

  it('returns 1 for unknown sizes', () => {
    expect(coverScale({ width: 0, height: 0 }, FRAME, 0)).toBe(1);
    expect(coverScale(IMAGE, { width: 0, height: 100 }, 0)).toBe(1);
  });
});

describe('clampOffset', () => {
  it('allows panning only along the overflowing axis', () => {
    // Shown at 200 × 100 in a 100 × 100 frame: ±50 horizontally, none vertically.
    expect(clampOffset(state({ offset: { x: 30, y: 20 } }))).toEqual({ x: 30, y: 0 });
    expect(clampOffset(state({ offset: { x: 500, y: -500 } }))).toEqual({ x: 50, y: 0 });
    expect(clampOffset(state({ offset: { x: -500, y: 0 } }))).toEqual({ x: -50, y: 0 });
  });

  it('widens the range with zoom', () => {
    // Zoom 2: 400 × 200 on screen → ±150, ±50.
    expect(clampOffset(state({ zoom: 2, offset: { x: 999, y: 999 } }))).toEqual({ x: 150, y: 50 });
    expect(clampOffset(state({ zoom: 2, offset: { x: -999, y: -999 } }))).toEqual({ x: -150, y: -50 });
    expect(clampOffset(state({ zoom: 2, offset: { x: 10, y: -20 } }))).toEqual({ x: 10, y: -20 });
  });

  it('swaps the pannable axis at 90° and 270°', () => {
    expect(clampOffset(state({ rotation: 90, offset: { x: 500, y: 500 } }))).toEqual({ x: 0, y: 50 });
    expect(clampOffset(state({ rotation: 270, offset: { x: -500, y: -500 } }))).toEqual({ x: 0, y: -50 });
    expect(clampOffset(state({ rotation: 180, offset: { x: 500, y: 500 } }))).toEqual({ x: 50, y: 0 });
  });

  it('never leaves the frame uncovered, at any angle, zoom or offset', () => {
    const offsets: CropPoint[] = [
      { x: 0, y: 0 }, { x: 1000, y: 0 }, { x: -1000, y: 250 }, { x: 37, y: -1000 }, { x: -80, y: 60 }, { x: 5000, y: 5000 },
    ];
    const frames: CropSize[] = [FRAME, { width: 160, height: 90 }, { width: 90, height: 160 }];
    for (const frame of frames) {
      for (const rotation of [0, 15, 45, 60, 90, 135, 180, 222, 270, 300, -30]) {
        for (const zoom of [1, 1.3, 2, 4]) {
          for (const offset of offsets) {
            const s = state({ frame, rotation, zoom, offset });
            const clamped = clampOffset(s);
            expect(frameIsCovered(s, clamped)).toBe(true);
          }
        }
      }
    }
  });

  it('leaves an offset that is already valid alone, at an angle too', () => {
    const s = state({ rotation: 30, zoom: 3, offset: { x: 12, y: -7 } });
    expect(frameIsCovered(s, s.offset)).toBe(true);
    const clamped = clampOffset(s);
    expect(clamped.x).toBeCloseTo(12);
    expect(clamped.y).toBeCloseTo(-7);
  });

  it('is idempotent', () => {
    const s = state({ rotation: 40, zoom: 1.7, offset: { x: 400, y: -300 } });
    const once = clampOffset(s);
    const twice = clampOffset({ ...s, offset: once });
    expect(twice.x).toBeCloseTo(once.x);
    expect(twice.y).toBeCloseTo(once.y);
  });

  it('centres when sizes are unknown or the offset is not a number', () => {
    expect(clampOffset(state({ image: { width: 0, height: 0 }, offset: { x: 9, y: 9 } }))).toEqual({ x: 0, y: 0 });
    expect(clampOffset(state({ zoom: 2, offset: { x: NaN, y: Infinity } }))).toEqual({ x: 0, y: 0 });
  });
});

describe('zoomAround', () => {
  it('keeps the centre when zooming about the centre of a centred image', () => {
    expect(zoomAround({ x: 0, y: 0 }, 1, 2)).toEqual({ x: 0, y: 0 });
  });

  it('scales the offset when zooming about the centre', () => {
    expect(zoomAround({ x: 10, y: -5 }, 1, 2)).toEqual({ x: 20, y: -10 });
  });

  it('keeps the image point under the focal point fixed', () => {
    const offset = { x: 10, y: 20 };
    const focal = { x: 40, y: -30 };
    const next = zoomAround(offset, 1.5, 3, focal);
    // The image point under the focal: (focal − offset) / zoom, in units of the base scale.
    const before = { x: (focal.x - offset.x) / 1.5, y: (focal.y - offset.y) / 1.5 };
    const after = { x: (focal.x - next.x) / 3, y: (focal.y - next.y) / 3 };
    expect(after.x).toBeCloseTo(before.x);
    expect(after.y).toBeCloseTo(before.y);
  });

  it('ignores a bad zoom', () => {
    expect(zoomAround({ x: 1, y: 2 }, 0, 2)).toEqual({ x: 1, y: 2 });
  });
});

describe('rotateOffset / flipOffset', () => {
  it('turns the offset with the image and rescales it to the new cover scale', () => {
    const frame = { width: 300, height: 100 };
    // 0° covers at 0.75, 90° at 1.5: the offset doubles as it turns a quarter.
    expect(rotateOffset({ x: 10, y: 0 }, 0, 90, IMAGE, frame)).toEqual({ x: 0, y: 20 });
    expect(rotateOffset({ x: 0, y: 20 }, 90, 0, IMAGE, frame)).toEqual({ x: 10, y: 0 });
  });

  it('keeps the same source pixel under the frame centre through a rotation', () => {
    const before = state({ zoom: 2, offset: { x: 60, y: -20 } });
    const offset = rotateOffset(before.offset, 0, 90, IMAGE, FRAME);
    const after = state({ zoom: 2, rotation: 90, offset });
    const centreBefore = rotatePoint({ x: -before.offset.x / totalScale(before), y: -before.offset.y / totalScale(before) }, 0);
    const centreAfter = rotatePoint({ x: -after.offset.x / totalScale(after), y: -after.offset.y / totalScale(after) }, -90);
    expect(centreAfter.x).toBeCloseTo(centreBefore.x);
    expect(centreAfter.y).toBeCloseTo(centreBefore.y);
  });

  it('mirrors the offset on the flipped axis, in the image’s own axes', () => {
    expect(flipOffset({ x: 10, y: 5 }, 0, 'horizontal')).toEqual({ x: -10, y: 5 });
    expect(flipOffset({ x: 10, y: 5 }, 0, 'vertical')).toEqual({ x: 10, y: -5 });
    // At 90° the image's horizontal axis is the screen's vertical one.
    expect(flipOffset({ x: 10, y: 5 }, 90, 'horizontal')).toEqual({ x: 10, y: -5 });
  });
});

describe('rebaseOffset', () => {
  const anchor = { x: 30, y: 0, zoom: 2, rotation: 0, flipHorizontal: false, flipVertical: false };

  it('returns the same offset for the same transform', () => {
    expect(rebaseOffset(anchor, { zoom: 2, rotation: 0 }, IMAGE, FRAME)).toEqual({ x: 30, y: 0 });
  });

  it('scales with zoom, turns with rotation and mirrors with a flip', () => {
    expect(rebaseOffset(anchor, { zoom: 4, rotation: 0 }, IMAGE, FRAME)).toEqual({ x: 60, y: 0 });
    expect(rebaseOffset(anchor, { zoom: 2, rotation: 90 }, IMAGE, FRAME)).toEqual({ x: 0, y: 30 });
    expect(rebaseOffset(anchor, { zoom: 2, rotation: 0, flip: { horizontal: true } }, IMAGE, FRAME)).toEqual({ x: -30, y: 0 });
    expect(rebaseOffset(anchor, { zoom: 2, rotation: 0, flip: { vertical: true } }, IMAGE, FRAME)).toEqual({ x: 30, y: 0 });
  });

  it('keeps the cropped region’s centre on the same source pixel', () => {
    // Which source pixel is under the frame centre: undo the offset, the rotation and the flip.
    const sourceCentre = (offset: CropPoint, zoom: number, rotation: number, flipH: boolean) => {
      const scale = totalScale(state({ zoom, rotation }));
      const local = rotatePoint({ x: -offset.x / scale, y: -offset.y / scale }, -rotation);
      return { x: flipH ? -local.x : local.x, y: local.y };
    };
    const start = { x: 40, y: -15, zoom: 1.5, rotation: 20, flipHorizontal: false, flipVertical: false };
    const expected = sourceCentre(start, 1.5, 20, false);
    for (const next of [
      { zoom: 3, rotation: 20, flip: {} },
      { zoom: 1.5, rotation: 110, flip: {} },
      { zoom: 2.2, rotation: 305, flip: { horizontal: true } },
    ]) {
      const offset = rebaseOffset(start, next, IMAGE, FRAME);
      const actual = sourceCentre(offset, next.zoom, next.rotation, !!next.flip.horizontal);
      expect(actual.x).toBeCloseTo(expected.x);
      expect(actual.y).toBeCloseTo(expected.y);
    }
  });
});

describe('getCropRect', () => {
  it('returns the centred square of a landscape image', () => {
    expect(getCropRect(state())).toEqual({
      x: 100, y: 0, width: 200, height: 200, rotation: 0, flipHorizontal: false, flipVertical: false,
    });
  });

  it('follows the pan: dragging the image right reveals its left side', () => {
    expect(getCropRect(state({ offset: { x: 50, y: 0 } }))).toMatchObject({ x: 0, y: 0, width: 200, height: 200 });
    expect(getCropRect(state({ offset: { x: -50, y: 0 } }))).toMatchObject({ x: 200, y: 0, width: 200, height: 200 });
    expect(getCropRect(state({ offset: { x: 25, y: 0 } }))).toMatchObject({ x: 50, y: 0 });
  });

  it('shrinks with zoom', () => {
    expect(getCropRect(state({ zoom: 2 }))).toMatchObject({ x: 150, y: 50, width: 100, height: 100 });
    expect(getCropRect(state({ zoom: 2, offset: { x: 150, y: 50 } }))).toMatchObject({ x: 0, y: 0, width: 100, height: 100 });
    expect(getCropRect(state({ zoom: 4, offset: { x: -999, y: -999 } }))).toMatchObject({ x: 350, y: 150, width: 50, height: 50 });
  });

  it('clamps an out-of-range offset before computing', () => {
    expect(getCropRect(state({ offset: { x: 9999, y: 9999 } }))).toMatchObject({ x: 0, y: 0, width: 200, height: 200 });
  });

  it('is expressed in the rotated image at 90° steps', () => {
    // Rotated 90° the image is 200 × 400; a centred square is at y = 100.
    expect(getCropRect(state({ rotation: 90 }))).toMatchObject({ x: 0, y: 100, width: 200, height: 200, rotation: 90 });
    expect(getCropRect(state({ rotation: 90, offset: { x: 0, y: 50 } }))).toMatchObject({ x: 0, y: 0 });
    expect(getCropRect(state({ rotation: -90 }))).toMatchObject({ x: 0, y: 100, rotation: 270 });
    expect(getCropRect(state({ rotation: 180, offset: { x: 50, y: 0 } }))).toMatchObject({ x: 0, y: 0, width: 200, height: 200, rotation: 180 });
  });

  it('uses the bounding box of the rotated image at other angles and stays inside it', () => {
    for (const rotation of [10, 45, 73, 200]) {
      for (const offset of [{ x: 0, y: 0 }, { x: 999, y: -999 }]) {
        const crop = getCropRect(state({ rotation, zoom: 1.5, offset }));
        const canvas = rotatedBounds(IMAGE, rotation);
        expect(crop.x).toBeGreaterThanOrEqual(0);
        expect(crop.y).toBeGreaterThanOrEqual(0);
        expect(crop.x + crop.width).toBeLessThanOrEqual(Math.round(canvas.width));
        expect(crop.y + crop.height).toBeLessThanOrEqual(Math.round(canvas.height));
        // The frame's aspect ratio survives (within rounding).
        expect(Math.abs(crop.width - crop.height)).toBeLessThanOrEqual(1);
      }
    }
    const centred = getCropRect(state({ rotation: 45 }));
    const canvas = rotatedBounds(IMAGE, 45);
    // Centred, to within the rounding to whole pixels.
    expect(Math.abs(centred.x + centred.width / 2 - canvas.width / 2)).toBeLessThanOrEqual(1);
    expect(Math.abs(centred.y + centred.height / 2 - canvas.height / 2)).toBeLessThanOrEqual(1);
  });

  it('keeps the frame aspect ratio', () => {
    const crop = getCropRect(state({ frame: { width: 160, height: 90 }, zoom: 1.25 }));
    expect(crop.width / crop.height).toBeCloseTo(16 / 9, 1);
  });

  it('reports the flips', () => {
    expect(getCropRect(state(), { horizontal: true })).toMatchObject({ flipHorizontal: true, flipVertical: false });
    expect(getCropRect(state(), { vertical: true })).toMatchObject({ flipHorizontal: false, flipVertical: true });
  });

  it('returns an empty rectangle before the sizes are known', () => {
    expect(getCropRect(state({ image: { width: 0, height: 0 } }))).toMatchObject({ x: 0, y: 0, width: 0, height: 0 });
  });

  it('returns whole pixels', () => {
    const crop = getCropRect(state({ image: { width: 333, height: 217 }, zoom: 1.37, offset: { x: 11.3, y: -4.9 } }));
    for (const value of [crop.x, crop.y, crop.width, crop.height]) expect(Number.isInteger(value)).toBe(true);
  });
});

describe('sameCrop', () => {
  it('compares by value', () => {
    const a = getCropRect(state());
    expect(sameCrop(a, { ...a })).toBe(true);
    expect(sameCrop(a, { ...a, x: a.x + 1 })).toBe(false);
    expect(sameCrop(a, { ...a, flipVertical: true })).toBe(false);
    expect(sameCrop(a, null)).toBe(false);
    expect(sameCrop(null, null)).toBe(true);
  });
});
