/**
 * `@plocks/test-utils/native` — helpers for native tests (React Native Testing
 * Library on React Native's or Expo's Jest preset). Everything React Native
 * Testing Library exports is re-exported, so a test needs one import:
 *
 * ```tsx
 * import { renderWithPlocks, screen, fireEvent, selectOption } from '@plocks/test-utils/native';
 * ```
 */
export * from '@testing-library/react-native';

export { renderWithPlocks } from './render';
export type { RenderWithPlocksOptions, RenderWithPlocksResult } from './render';
export { PlocksTestProvider, createPlocksWrapper } from '../shared/provider';
export type { PlocksTestProviderProps } from '../shared/provider';

export { fireLayout, setElementRect } from './layout';
export { installLayoutShim, resetLayout, setDefaultRect } from './measure';
export { advanceTimers, enableFakeTimers, restoreRealTimers, settle } from './timers';
export { expectA11yState, getA11yState, isChecked, isDisabled, isExpanded, isSelected } from './a11y';
export {
  findDialog,
  findToast,
  getDialog,
  getMenu,
  getPopover,
  getToast,
  pressAndroidBack,
  pressBackdrop,
  queryAllToasts,
  queryDialog,
  queryMenu,
  queryPopover,
  queryToast,
} from './overlays';
export { waitForToastToHide } from './toast';
export {
  chooseMenuItem,
  chooseOption,
  drag,
  dragSlider,
  fillAutoComplete,
  openMenu,
  openSelect,
  selectMenuItem,
  selectOption,
} from './interactions';
export type { ElementOrName } from './interactions';
export type { TextMatch } from './tree';

export type { DragOptions, DragPoint, DragSliderOptions } from '../shared/slider';
export type { WaitForToastToHideOptions } from '../shared/toast';
export type {
  A11yState,
  AdvanceTimersOptions,
  PlocksI18nResources,
  PlocksMessages,
  PlocksTestProviderOptions,
  TestRect,
} from '../shared/types';
