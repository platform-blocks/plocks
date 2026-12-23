import { resolveOptionalModule } from '../../utils/optionalModule';

/** A device orientation reading, in degrees. */
export interface OrientationReading {
  /** Front-to-back tilt. */
  beta: number;
  /** Left-to-right tilt. */
  gamma: number;
}

/** The parts of `expo-sensors` (an optional dependency) used here. */
interface ExpoSensorsModule {
  DeviceMotion?: {
    addListener: (
      listener: (measurement: { rotation?: { beta?: number; gamma?: number } | null }) => void
    ) => { remove: () => void };
    setUpdateInterval?: (intervalMs: number) => void;
  };
}

// The require sits lexically inside its own try/catch so Metro treats the
// package as optional (see utils/optionalModule). This file is the native
// implementation only: `orientation.web.ts` replaces it in web bundles, which
// therefore never reference `expo-sensors`.
const loadSensors = () =>
  resolveOptionalModule<ExpoSensorsModule>('expo-sensors', {
    loader: () => { try { return require('expo-sensors'); } catch { return null; } },
  });

const RAD_TO_DEG = 180 / Math.PI;

/**
 * Subscribes to the device's orientation (iOS / Android) through the optional
 * `expo-sensors` package. Returns the unsubscribe function, or `null` when the
 * package is not installed, in which case nothing is reported.
 */
export function subscribeOrientation(listener: (reading: OrientationReading) => void): (() => void) | null {
  const motion = loadSensors()?.DeviceMotion;
  if (!motion || typeof motion.addListener !== 'function') return null;
  try {
    motion.setUpdateInterval?.(16);
    const subscription = motion.addListener((measurement) => {
      const rotation = measurement?.rotation;
      if (!rotation || typeof rotation.beta !== 'number' || typeof rotation.gamma !== 'number') return;
      listener({ beta: rotation.beta * RAD_TO_DEG, gamma: rotation.gamma * RAD_TO_DEG });
    });
    return () => subscription.remove();
  } catch {
    return null;
  }
}

/** Web only (iOS Safari asks for motion access); nothing to do on native. */
export function requestOrientationPermission(): void {}
