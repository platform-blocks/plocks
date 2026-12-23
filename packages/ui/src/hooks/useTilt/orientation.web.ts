import { hasDOM } from '../../core/platform/flags';

/** A device orientation reading, in degrees. */
export interface OrientationReading {
  /** Front-to-back tilt. */
  beta: number;
  /** Left-to-right tilt. */
  gamma: number;
}

/**
 * Subscribes to the browser's `deviceorientation` event. Returns the
 * unsubscribe function, or `null` where there is no `window` (static rendering).
 * Devices without the sensor report `null` angles, which are skipped.
 */
export function subscribeOrientation(listener: (reading: OrientationReading) => void): (() => void) | null {
  if (!hasDOM) return null;
  const onOrientation = (event: Event) => {
    const { beta, gamma } = event as DeviceOrientationEvent;
    if (typeof beta !== 'number' || typeof gamma !== 'number') return;
    listener({ beta, gamma });
  };
  window.addEventListener('deviceorientation', onOrientation);
  return () => window.removeEventListener('deviceorientation', onOrientation);
}

/**
 * iOS Safari only delivers orientation events after
 * `DeviceOrientationEvent.requestPermission()` was called from a user gesture.
 * Call this from one (the hook does on the first pointer press); it is a no-op
 * everywhere else.
 */
export function requestOrientationPermission(): void {
  const ctor = (globalThis as { DeviceOrientationEvent?: { requestPermission?: () => Promise<unknown> } })
    .DeviceOrientationEvent;
  if (typeof ctor?.requestPermission !== 'function') return;
  try {
    void ctor.requestPermission().catch(() => {});
  } catch {
    // Not in a user gesture, or the API changed: stay pointer-only.
  }
}
