/** Wraps any number of degrees into `[0, 360)`. */
export function normalizeHue(hue: number): number {
  if (!Number.isFinite(hue)) return 0;
  const wrapped = ((hue % 360) + 360) % 360;
  // `-0` and the float that rounds up to a full turn both mean 0.
  return wrapped === 0 || wrapped >= 360 ? 0 : wrapped;
}

const clampPercent = (value: number) => (Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 0);

const toHexByte = (channel: number) => {
  const byte = Math.round(Math.min(1, Math.max(0, channel)) * 255);
  return byte.toString(16).padStart(2, '0');
};

/**
 * The color at a hue, as a `#rrggbb` string.
 *
 * @param hue Hue in degrees; any number, wrapped into `[0, 360)`.
 * @param saturation Saturation, `0`–`100`. Default `100`.
 * @param lightness Lightness, `0`–`100`. Default `50`.
 *
 * @example
 * hueToColor(0)          // '#ff0000'
 * hueToColor(210, 80, 40) // '#1466b8'
 */
export function hueToColor(hue: number, saturation: number = 100, lightness: number = 50): string {
  const h = normalizeHue(hue);
  const s = clampPercent(saturation) / 100;
  const l = clampPercent(lightness) / 100;

  const chroma = (1 - Math.abs(2 * l - 1)) * s;
  const sector = h / 60;
  const x = chroma * (1 - Math.abs((sector % 2) - 1));
  const m = l - chroma / 2;

  let r = 0;
  let g = 0;
  let b = 0;
  if (sector < 1) [r, g, b] = [chroma, x, 0];
  else if (sector < 2) [r, g, b] = [x, chroma, 0];
  else if (sector < 3) [r, g, b] = [0, chroma, x];
  else if (sector < 4) [r, g, b] = [0, x, chroma];
  else if (sector < 5) [r, g, b] = [x, 0, chroma];
  else [r, g, b] = [chroma, 0, x];

  return `#${toHexByte(r + m)}${toHexByte(g + m)}${toHexByte(b + m)}`;
}

/**
 * The angle of a point around a center, in degrees clockwise from 12 o'clock
 * (`[0, 360)`), in screen coordinates where y grows downward.
 */
export function angleFromPoint(x: number, y: number, centerX: number, centerY: number): number {
  const degrees = (Math.atan2(x - centerX, centerY - y) * 180) / Math.PI;
  return normalizeHue(degrees);
}

/** The point at `angle` (degrees clockwise from 12 o'clock) on a circle. */
export function pointOnCircle(centerX: number, centerY: number, radius: number, angle: number) {
  const radians = (angle * Math.PI) / 180;
  return {
    x: centerX + Math.sin(radians) * radius,
    y: centerY - Math.cos(radians) * radius,
  };
}
