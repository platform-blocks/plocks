/** Largest-Triangle-Three-Buckets sampling. Keeps endpoints and original objects. */
export function decimate<T extends { x: number; y: number }>(data: T[], threshold: number): T[] {
  // Zero disables sampling. Gaps must survive rather than becoming connected lines.
  if (!Number.isFinite(threshold) || threshold <= 0 || data.length <= threshold ||
      data.some(point => !Number.isFinite(point.x) || !Number.isFinite(point.y))) return data;
  const count = Math.max(1, Math.floor(threshold));
  if (count === 1) return data.slice(0, 1);
  if (count === 2) return [data[0], data[data.length - 1]];
  const every = (data.length - 2) / (count - 2);
  const sampled = [data[0]];
  let anchor = 0;
  for (let bucket = 0; bucket < count - 2; bucket++) {
    const nextStart = Math.floor((bucket + 1) * every) + 1;
    const nextEnd = Math.min(Math.floor((bucket + 2) * every) + 1, data.length);
    let avgX = 0;
    let avgY = 0;
    for (let i = nextStart; i < nextEnd; i++) { avgX += data[i].x; avgY += data[i].y; }
    avgX /= nextEnd - nextStart;
    avgY /= nextEnd - nextStart;
    const start = Math.floor(bucket * every) + 1;
    const end = Math.min(nextStart, data.length - 1);
    const a = data[anchor];
    let best = start;
    let maxArea = -1;
    for (let i = start; i < end; i++) {
      const point = data[i];
      const area = Math.abs((a.x - avgX) * (point.y - a.y) - (a.x - point.x) * (avgY - a.y));
      if (area > maxArea) { maxArea = area; best = i; }
    }
    sampled.push(data[best]);
    anchor = best;
  }
  sampled.push(data[data.length - 1]);
  return sampled;
}
