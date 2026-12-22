import { decimate } from '../../src/utils/decimate';

it('keeps a spike in the first bucket and both endpoints', () => {
  const data = Array.from({ length: 100 }, (_, x) => ({ x, y: x === 5 ? 100 : 0 }));
  const result = decimate(data, 10);
  expect(result).toHaveLength(10);
  expect(result).toContain(data[5]);
  expect(result[0]).toBe(data[0]);
  expect(result[9]).toBe(data[99]);
});

it('samples flat irregular series without duplicate or unordered points', () => {
  const data = Array.from({ length: 100 }, (_, x) => ({ x: x * x, y: 2 }));
  const result = decimate(data, 12);
  expect(new Set(result).size).toBe(12);
  expect(result.every((p, i) => i === 0 || p.x > result[i - 1].x)).toBe(true);
});

it('handles disabled, invalid, and tiny thresholds', () => {
  const data = [{ x: 0, y: 1 }, { x: 1, y: 3 }, { x: 2, y: 0 }];
  for (const count of [0, -1, NaN, Infinity, 3]) expect(decimate(data, count)).toBe(data);
  expect(decimate(data, 1)).toEqual([data[0]]);
  expect(decimate(data, 2)).toEqual([data[0], data[2]]);
  expect(decimate([], 1)).toEqual([]);
});

it('retains gaps instead of drawing through missing data', () => {
  const data = [{ x: 0, y: 1 }, { x: 1, y: NaN }, { x: 2, y: 2 }];
  expect(decimate(data, 2)).toBe(data);
});
