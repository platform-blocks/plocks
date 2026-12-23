import type React from 'react';
import type { TreeNode, TreeNodeState } from '../Tree';
import type { StylesApiProps } from '../../core/theme/slotStyles';
import type { FieldStylesNames } from '../_internal/Field/Field';
import type { FieldBaseProps } from '../_internal/Field/fieldProps';
import type { PlacementType } from '../../core/utils/positioning-enhanced';
/**
 * Named parts of a TreeSelect, for the `styles` prop and
 * `theme.components.TreeSelect.styles`.
 *
 * - `root` — the outer wrapper (label, trigger and messages)
 * - `label` — the label text
 * - `description` — the description text under the label
 * - `error` — the error message text
 * - `helperText` — the helper (or success) message text
 * - `frame` — the bordered trigger box
 * - `input` — the selected value / placeholder text
 * - `startSection` — wrapper around `startSection`
 * - `endSection` — wrapper around the chevron
 * - `pills` — the row of selected-value pills under the trigger (`multiple` / `checkbox`)
 * - `pill` — one built-in pill (not applied to `renderPill` output)
 * - `dropdown` — the floating tree surface
 */
export type TreeSelectStylesNames = FieldStylesNames | 'frame' | 'input' | 'startSection' | 'endSection' | 'pills' | 'pill' | 'dropdown';
interface TreeSelectSharedProps extends FieldBaseProps, StylesApiProps<TreeSelectStylesNames, TreeSelectProps> {
  data: TreeNode[];
  placeholder?: string; expandOnClick?: boolean; checkStrictly?: boolean; checkedStrategy?: 'child' | 'all' | 'parent';
  onRemove?: (value: string) => void; maxDisplayedValues?: number; maxDisplayedValuesContent?: React.ReactNode; maxValues?: number;
  searchable?: boolean; searchValue?: string; defaultSearchValue?: string; onSearchChange?: (query: string) => void;
  filter?: (node: TreeNode, query: string) => boolean; clearSearchOnChange?: boolean; nothingFoundMessage?: React.ReactNode;
  clearable?: boolean; allowDeselect?: boolean; withLines?: boolean; renderNode?: (node: TreeNode, state: TreeNodeState) => React.ReactNode;
  /** Custom rendering of one selected-value pill in `multiple` and `checkbox` modes; `remove` deselects that value and `disabled` mirrors the field's disabled / read-only state. */
  renderPill?: (node: TreeNode, helpers: { remove: () => void; disabled: boolean }) => React.ReactNode;
  maxDropdownHeight?: number; expandedValues?: string[]; defaultExpandedValues?: string[]; defaultExpandAll?: boolean; onExpandedChange?: (ids: string[]) => void;
  dropdownOpened?: boolean; defaultDropdownOpened?: boolean; onDropdownOpen?: () => void; onDropdownClose?: () => void;
  position?: PlacementType; dropdownWidth?: number | 'target';
  offset?: number; startSection?: React.ReactNode;
}

export interface TreeSelectSingleProps extends TreeSelectSharedProps { mode?: 'single'; value?: string | null; defaultValue?: string | null; onChange?: (value: string | null) => void }
export interface TreeSelectMultipleProps extends TreeSelectSharedProps { mode: 'multiple' | 'checkbox'; value?: string[]; defaultValue?: string[]; onChange?: (value: string[]) => void }
export type TreeSelectProps = TreeSelectSingleProps | TreeSelectMultipleProps;
