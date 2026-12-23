/**
 * `@plocks/test-utils` — the parts that do not depend on a Testing Library:
 * the provider wrapper and the shared types. The helpers live in
 * `@plocks/test-utils/native` and `@plocks/test-utils/web`, and the Jest setup
 * modules in `@plocks/test-utils/jest-setup` and `@plocks/test-utils/jest-setup-web`.
 */
export { PlocksTestProvider, createPlocksWrapper, resolveProviderProps } from './shared/provider';
export type { PlocksTestProviderProps } from './shared/provider';
export { DEFAULT_RECT } from './shared/state';
export type { DragOptions, DragPoint, DragSliderOptions } from './shared/slider';
export type {
  A11yState,
  AdvanceTimersOptions,
  PlocksI18nResources,
  PlocksMessages,
  PlocksTestProviderOptions,
  TestRect,
} from './shared/types';
