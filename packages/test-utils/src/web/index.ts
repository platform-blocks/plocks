/**
 * `@plocks/test-utils/web` — helpers for web DOM tests (react-native-web in
 * jsdom, with `@testing-library/react`). Everything Testing Library exports is
 * re-exported, so a test needs one import:
 *
 * ```tsx
 * import { renderWithPlocks, screen, fireEvent, selectOption } from '@plocks/test-utils/web';
 * ```
 */
export * from '@testing-library/react';

export { renderWithPlocks } from './render';
export type { RenderWithPlocksOptions, RenderWithPlocksResult } from './render';
export { PlocksTestProvider, createPlocksWrapper } from '../shared/provider';
export type { PlocksTestProviderProps } from '../shared/provider';

export { fireIntersection, fireLayout, setMediaQuery } from './layout';
export { installLayoutShim, resetLayout, setDefaultRect, setElementRect } from './shim';
export { advanceTimers, enableFakeTimers, restoreRealTimers, settle } from './timers';
export { expectA11yState, getA11yState, isChecked, isDisabled, isExpanded, isSelected } from './a11y';
export {
  findDialog,
  findToast,
  getDialog,
  getMenu,
  getPopover,
  getToast,
  pressBackdrop,
  pressEscape,
  pressOutside,
  queryAllToasts,
  queryDialog,
  queryMenu,
  queryPopover,
  queryToast,
} from './overlays';
export type { TextMatch } from './overlays';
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
