import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';

import type { RadiusValue } from '../../core/theme/radius';
import type { StyleProps } from '../../core/utils/spacing';

export type CompareSliderOrientation = 'horizontal' | 'vertical';

/** What a custom `handle` render function receives. */
export interface CompareSliderHandleState {
  /** Divider position, `0`–`100`. */
  value: number;
  /** Axis the divider moves along. */
  orientation: CompareSliderOrientation;
  /** `true` while the divider is being dragged. */
  dragging: boolean;
  /** `true` while the handle has keyboard focus (web). */
  focused: boolean;
  /** `true` when the control is disabled. */
  disabled: boolean;
}

export interface CompareSliderProps extends StyleProps {
  /**
   * Content shown on the leading side of the divider (left in LTR, right in
   * RTL, top when vertical). Any node works, not only images.
   */
  before: ReactNode;
  /** Content shown on the trailing side of the divider. */
  after: ReactNode;

  /** Controlled divider position, `0`–`100` (percent of the container from its leading edge). */
  value?: number;
  /**
   * Initial divider position while uncontrolled.
   * @default 50
   */
  defaultValue?: number;
  /** Called with every new position while dragging, hovering or using the keyboard. */
  onChange?: (value: number) => void;
  /** Called when a drag is released, the pointer leaves (`trackOnHover`) or after each keyboard step. */
  onChangeEnd?: (value: number) => void;

  /**
   * Axis the divider moves along. `'vertical'` reveals top to bottom.
   * @default 'horizontal'
   */
  orientation?: CompareSliderOrientation;

  /** Custom handle: a node, or a function of the current state. */
  handle?: ReactNode | ((state: CompareSliderHandleState) => ReactNode);
  /**
   * Show the grab handle on the divider. The divider stays draggable and
   * keyboard-focusable without it.
   * @default true
   */
  withHandle?: boolean;
  /** Divider line color: a palette token (`'primary'`), `'primary.6'` shade syntax or any CSS color. Defaults to the theme surface color. */
  dividerColor?: string;
  /**
   * Divider line thickness in px. `0` hides the line.
   * @default 2
   */
  dividerWidth?: number;

  /**
   * Web: the divider follows the pointer while it hovers the component, with no
   * press needed. Ignored on native, where there is no hover.
   * @default false
   */
  trackOnHover?: boolean;

  /**
   * Disable dragging, hover tracking and keyboard control.
   * @default false
   */
  disabled?: boolean;
  /**
   * Arrow-key step, in percent. Shift+arrow moves ten steps.
   * @default 1
   */
  step?: number;
  /**
   * PageUp / PageDown step, in percent.
   * @default 10
   */
  largeStep?: number;

  /** Corner radius: size token, px number, `'none'` or `'full'`. */
  radius?: RadiusValue;

  /**
   * Accessible name of the slider.
   * @default 'Comparison slider'
   */
  accessibilityLabel?: string;
  /** Accessible name of the slider (alias of `accessibilityLabel`). */
  'aria-label'?: string;

  /** Style for the root container. */
  style?: StyleProp<ViewStyle>;
  testID?: string;
}
