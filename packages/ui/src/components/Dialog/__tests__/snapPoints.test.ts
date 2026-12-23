import { pickSnapTarget, resolveSnapHeights, resolveSnapPoint, sortSnapIndices } from '../snapPoints';

describe('snap point helpers', () => {
  it('resolves fractions, px, percentages and content', () => {
    expect(resolveSnapPoint(0.5, 800)).toBe(400);
    expect(resolveSnapPoint(1, 800)).toBe(800);
    expect(resolveSnapPoint(320, 800)).toBe(320);
    expect(resolveSnapPoint('25%', 800)).toBe(200);
    expect(resolveSnapPoint('240px', 800)).toBe(240);
    expect(resolveSnapPoint('content', 800, 350)).toBe(350);
  });

  it('clamps to the available height and falls back to it for nonsense', () => {
    expect(resolveSnapPoint(2000, 800)).toBe(800);
    expect(resolveSnapPoint('content', 800)).toBe(800);
    expect(resolveSnapPoint('tall', 800)).toBe(800);
    expect(resolveSnapPoint('content', 800, 1200)).toBe(800);
  });

  it('keeps the given order and sorts indices by height', () => {
    const heights = resolveSnapHeights([1, 0.25, 0.5], 800);
    expect(heights).toEqual([800, 200, 400]);
    expect(sortSnapIndices(heights)).toEqual([1, 2, 0]);
    expect(resolveSnapHeights(undefined, 800)).toEqual([]);
  });

  it('picks the nearest snap point at rest', () => {
    expect(pickSnapTarget([200, 400, 800], 290, 0, true)).toBe(0);
    expect(pickSnapTarget([200, 400, 800], 310, 0, true)).toBe(1);
    expect(pickSnapTarget([200, 400, 800], 700, 0, true)).toBe(2);
  });

  it('lets velocity carry the sheet to a further snap point', () => {
    // Barely off 400, but flicked upward hard.
    expect(pickSnapTarget([200, 400, 800], 420, -2, true)).toBe(2);
    // Flicked downward from 400.
    expect(pickSnapTarget([200, 400, 800], 380, 1, true)).toBe(0);
  });

  it('dismisses only below the lowest snap point, and only when dismissible', () => {
    expect(pickSnapTarget([200, 400], 100, 0, true)).toBe('dismiss');
    expect(pickSnapTarget([200, 400], 180, 0.6, true)).toBe('dismiss');
    expect(pickSnapTarget([200, 400], 180, 0, true)).toBe(0);
    expect(pickSnapTarget([200, 400], 100, 0, false)).toBe(0);
    // A hard downward flick from above the lowest point lands on it instead.
    expect(pickSnapTarget([200, 400], 300, 3, true)).toBe(0);
  });
});
