/**
 * expo-haptics for tests: every function is a `jest.fn()` that resolves, so a
 * test can assert a haptic fired. `@plocks/test-utils/jest-setup` installs it
 * when expo-haptics is installed.
 */
export const ImpactFeedbackStyle = {
  Light: 'light',
  Medium: 'medium',
  Heavy: 'heavy',
  Rigid: 'rigid',
  Soft: 'soft',
} as const;

export const NotificationFeedbackType = {
  Success: 'success',
  Warning: 'warning',
  Error: 'error',
} as const;

export const AndroidHaptics = {
  Confirm: 'confirm',
  Reject: 'reject',
  Gesture_Start: 'gesture-start',
  Gesture_End: 'gesture-end',
  Toggle_On: 'toggle-on',
  Toggle_Off: 'toggle-off',
  Clock_Tick: 'clock-tick',
  Context_Click: 'context-click',
  Drag_Start: 'drag-start',
  Keyboard_Tap: 'keyboard-tap',
  Keyboard_Press: 'keyboard-press',
  Keyboard_Release: 'keyboard-release',
  Long_Press: 'long-press',
  Virtual_Key: 'virtual-key',
  Virtual_Key_Release: 'virtual-key-release',
  No_Haptics: 'no-haptics',
  Segment_Tick: 'segment-tick',
  Segment_Frequent_Tick: 'segment-frequent-tick',
  Text_Handle_Move: 'text-handle-move',
} as const;

const resolved = () => jest.fn((..._args: unknown[]): Promise<void> => Promise.resolve());

export const impactAsync = resolved();
export const notificationAsync = resolved();
export const selectionAsync = resolved();
export const performAndroidHapticsAsync = resolved();
