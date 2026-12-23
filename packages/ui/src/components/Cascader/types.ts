import type React from 'react';
import type { StylesApiProps } from '../../core/theme/slotStyles';
import type { FieldStylesNames } from '../_internal/Field/Field';
import type { FieldBaseProps } from '../_internal/Field/fieldProps';
import type { PlacementType } from '../../core/utils/positioning-enhanced';
export interface CascaderOption { value: string; label?: string; children?: CascaderOption[]; disabled?: boolean }
/**
 * Named parts of a Cascader, for the `styles` prop and
 * `theme.components.Cascader.styles`.
 *
 * - `root` — the outer wrapper (label, trigger and messages)
 * - `label` — the label text
 * - `description` — the description text under the label
 * - `error` — the error message text
 * - `helperText` — the helper (or success) message text
 * - `frame` — the bordered trigger box
 * - `input` — the selected path / placeholder text
 * - `startSection` — wrapper around `startSection`
 * - `endSection` — wrapper around the chevron
 * - `dropdown` — the floating options surface
 * - `option` — one option row (in a column or in the search results)
 */
export type CascaderStylesNames = FieldStylesNames | 'frame' | 'input' | 'startSection' | 'endSection' | 'dropdown' | 'option';
export interface CascaderProps extends FieldBaseProps, StylesApiProps<CascaderStylesNames, CascaderProps> {
  data: CascaderOption[]; value?: string[] | null; defaultValue?: string[] | null; onChange?: (path: string[] | null, options: CascaderOption[]) => void;
  placeholder?: string; changeOnSelect?: boolean; allowDeselect?: boolean; closeOnSelect?: boolean;
  expandTrigger?: 'click' | 'hover';
  /** Protect diagonal pointer travel into the child column; buffer is in pixels. @default true */
  safeAreaPolygon?: boolean | { buffer?: number }; withColumns?: boolean;
  maxDisplayedLevels?: number; previousLevelsControlLabel?: string; nextLevelsControlLabel?: string;
  searchable?: boolean; filter?: (query: string, path: CascaderOption[]) => boolean; renderSearchOption?: (path: CascaderOption[]) => React.ReactNode;
  searchValue?: string; defaultSearchValue?: string; onSearchChange?: (query: string) => void; nothingFoundMessage?: React.ReactNode; openOnFocus?: boolean;
  separator?: string; formatValue?: (path: CascaderOption[]) => string; columnWidth?: number; maxDropdownHeight?: number;
  renderOption?: (option: CascaderOption, level: number) => React.ReactNode; withCheckIcon?: boolean; checkIconPosition?: 'start' | 'end';
  clearable?: boolean; dropdownOpened?: boolean; defaultDropdownOpened?: boolean; onDropdownOpen?: () => void; onDropdownClose?: () => void;
  position?: PlacementType; offset?: number; dropdownWidth?: number | 'target'; startSection?: React.ReactNode;
}
