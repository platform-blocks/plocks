import type React from 'react';
import type { GestureResponderEvent, StyleProp, ViewStyle } from 'react-native';

import type { ComponentSizeValue } from '../../core/theme/componentSize';
import type { WebKeyboardEvent } from '../../core/platform/webProps';
import type { BaseProps } from '../../core/types/base';

export interface TreeNode<T = unknown> {
  id: string;
  label: string;
  children?: TreeNode<T>[];
  /**
   * Marks a node as a branch before its children exist — the disclosure control
   * renders, and pressing it calls `loadChildren`. Ignored once `children` is set.
   */
  hasChildren?: boolean;
  /**
   * Navigation target. On web the row renders as a real `<a href>`, so
   * cmd/middle-click, "copy link address" and crawlers all work; plain clicks
   * still go through `onNavigate`. Native has no anchor and falls back to a
   * pressable with the `link` role.
   */
  href?: string;
  startOpen?: boolean;
  icon?: React.ReactNode; // optional leading icon, branches included
  disabled?: boolean;
  selectable?: boolean; // override global selection mode
  data?: T; // arbitrary extra data
}

/**
 * The event behind a row activation: a press (pointer / touch) or, on web, the
 * key that activated the focused row (Enter / Space). Modifier flags
 * (`shiftKey`, `metaKey`, `ctrlKey`) are read off it for range selection.
 */
export type TreePressEvent = GestureResponderEvent | WebKeyboardEvent;

/** Everything a row knows about itself, handed to `renderLabel` / `renderEndSection`. */
export interface TreeNodeState {
  selected: boolean;
  /** Row is the tree's `activeId` / `activeHref` target — "you are here". */
  active: boolean;
  checked: boolean;
  indeterminate: boolean;
  expanded: boolean;
  disabled: boolean;
  /** Row holds the keyboard focus ring. */
  focused: boolean;
  /** `loadChildren` is in flight for this node. */
  loading: boolean;
  /** Node's own label matched the active `filterQuery`. */
  matched: boolean;
  depth: number;
}

/** A visible row: one entry per node the tree is currently showing, in display order. */
export interface TreeRow<T = unknown> {
  node: TreeNode<T>;
  depth: number;
  /** Position among visible rows — the axis keyboard nav, ranges and striping use. */
  index: number;
  parentId: string | null;
  isBranch: boolean;
  expanded: boolean;
  matched: boolean;
  /**
   * One entry per ancestor level: whether that ancestor has a following sibling,
   * i.e. whether its guide line continues past this row.
   */
  ancestorLines: boolean[];
  isLastChild: boolean;
  /** 1-based `aria-posinset` / `aria-setsize` among siblings. */
  posInSet: number;
  setSize: number;
}

/**
 * The same rows arranged as a tree, for the animated render path: a collapsing
 * branch keeps its children in this structure until the animation finishes,
 * while `TreeRow.index` stays -1 so they never count as visible.
 */
export interface TreeRenderNode<T = unknown> {
  row: TreeRow<T>;
  children: TreeRenderNode<T>[];
  /** Children are rendered — either the branch is open, or it is animating shut. */
  mounted: boolean;
}

/** Where `scrollTo` puts the row in the viewport. */
export type TreeScrollAlign = 'start' | 'center' | 'end' | 'nearest';

export interface TreeScrollToOptions {
  /**
   * Where the row lands in the viewport. `'nearest'` scrolls only as far as
   * needed (and not at all when the row is already visible). A virtualized
   * tree on native has no `'nearest'` and centers the row instead.
   * @default 'nearest'
   */
  align?: TreeScrollAlign;
  /**
   * Animate the scroll. Always off under reduced motion.
   * @default true
   */
  animated?: boolean;
}

/**
 * Brings one visible row into view. `useTreeState` calls the registered handler
 * once the row exists in `rows`; `index` is its position there.
 */
export type TreeScrollHandler = (id: string, index: number, options?: TreeScrollToOptions) => void;

/** The imperative surface `Tree` exposes through `controllerRef`. */
export interface TreeController {
  /** Ids from the root down to the node, ending in the node itself. `[]` for an unknown id. */
  getNodePath: (id: string) => string[];
  /** Opens every branch above the node, then scrolls its row into view. */
  scrollTo: (id: string, options?: TreeScrollToOptions) => void;
}

/**
 * The scroll container around a non-virtualized tree on native: a `ScrollView`
 * ref satisfies it. See `TreeProps.scrollRef`.
 */
export interface TreeScrollable {
  scrollTo: (options: { x?: number; y?: number; animated?: boolean }) => void;
  getInnerViewRef?: () => unknown;
  getNativeScrollRef?: () => unknown;
}

export type TreeCheckState = 'checked' | 'indeterminate' | 'unchecked';

/** Where the expand/collapse caret is drawn. See `TreeProps.disclosure`. */
export type TreeDisclosure = 'always' | 'nested' | 'none';

export interface TreeProps<T = unknown> extends BaseProps<ViewStyle> {
  data: TreeNode<T>[];
  /** Called when a leaf is activated, or when any node carrying `href` is pressed */
  onNavigate?: (node: TreeNode<T>) => void;
  /** Called when a node row is pressed. Return false to prevent default handling (selection, expand). */
  onNodePress?: (
    node: TreeNode<T>,
    context: { isBranch: boolean; event?: TreePressEvent }
  ) => boolean | void;
  /** Allow collapsing/expanding */
  collapsible?: boolean;
  /**
   * Where the expand/collapse caret is drawn, and whether every row reserves
   * its column.
   * - `'always'` — a caret on each branch, and the column held open on rows
   *   without one so labels line up whatever the row is.
   * - `'nested'` — top-level branches go bare and no row reserves the column,
   *   so the outermost rows read as headings (the theme's `sectionLabel` text
   *   role) and the whole tree sits flush against its edge. Branches still
   *   open when the row itself is pressed.
   * - `'none'` — no caret at any depth, and no column.
   * @default 'always'
   */
  disclosure?: TreeDisclosure;
  /**
   * Row density. Drives height, padding, indent and icon size (resolved from
   * the theme's control sizes, one step down — rows are compact controls). A
   * number is read as the label font size and the rest of the row scales with it.
   */
  size?: ComponentSizeValue;
  /** Indent size in px for each depth level. Defaults to the `size` scale. */
  indent?: number;
  /** Draw vertical guide lines connecting a branch to its descendants */
  showGuides?: boolean;
  /** Keep only one branch open per parent level */
  accordion?: boolean;
  /** Expand every branch. Reactive: flipping it back restores the initial expansion. */
  expandAll?: boolean;
  /** Custom render for label */
  renderLabel?: (
    node: TreeNode<T>,
    depth: number,
    isOpen: boolean,
    state: TreeNodeState
  ) => React.ReactNode;
  /** Trailing slot rendered at the end of a row (actions, counts, badges) */
  renderEndSection?: (node: TreeNode<T>, state: TreeNodeState) => React.ReactNode;
  /** Style applied to every row container */
  rowStyle?: StyleProp<ViewStyle>;
  /** Selection mode */
  selectionMode?: 'none' | 'single' | 'multiple';
  /** Controlled selected ids */
  selectedIds?: string[];
  /** Uncontrolled default selected ids */
  defaultSelectedIds?: string[];
  /** Selection change callback */
  onSelectionChange?: (ids: string[], node: TreeNode<T>) => void;
  /** Fired after selection changes with the node considered primary (first in selection) */
  onActiveNodeChange?: (node: TreeNode<T> | null, ids: string[]) => void;
  /** Enable checkboxes */
  checkboxes?: boolean;
  /** Controlled checked ids */
  checkedIds?: string[];
  /** Uncontrolled default checked ids */
  defaultCheckedIds?: string[];
  /** Checked change callback */
  onCheckedChange?: (ids: string[], node: TreeNode<T>) => void;
  /** Cascade checking to descendants */
  cascadeCheck?: boolean;
  /** Expand branches also when pressing label area (not just chevron) */
  expandOnClick?: boolean;
  /** Controlled external expansion state */
  expandedIds?: string[];
  /** Uncontrolled initial expansion, overriding each node's `startOpen` */
  defaultExpandedIds?: string[];
  /** Fired with the full expanded set whenever expansion changes */
  onExpandedIdsChange?: (ids: string[]) => void;
  /** Expansion change callback for a single node */
  onToggle?: (node: TreeNode<T>, expanded: boolean) => void;
  /** Fetch a branch's children on first expand. Node needs `hasChildren` to show a caret. */
  loadChildren?: (node: TreeNode<T>) => Promise<TreeNode<T>[]>;
  /** Filter query to highlight / hide unmatched nodes */
  filterQuery?: string;
  /** If true, nodes that don't match filter are hidden; otherwise all shown with highlight */
  hideFiltered?: boolean;
  /** Open the branches leading to filter matches while a query is active */
  autoExpandOnFilter?: boolean;
  /** Content when no results after filtering */
  noResultsFallback?: React.ReactNode;
  /** Custom highlight function for labels (return ReactNode) */
  highlight?: (label: string, query: string) => React.ReactNode;
  /** Apply alternating background stripes to rows */
  striped?: boolean;
  /** Animate branch expansion/collapse using the Collapse component (instant under reduced motion) */
  useAnimations?: boolean;
  /**
   * Render rows through a virtualized list, which fills the tree's height
   * (`h`, 320 by default). Disables expand/collapse animation.
   */
  virtualized?: boolean;
  /**
   * Arrow-key navigation, type-ahead and roving focus (web). Defaults to on.
   * The tree is then a single tab stop that tracks the focused row with
   * `aria-activedescendant`, per the WAI-ARIA tree pattern.
   */
  keyboardNavigation?: boolean;
  /**
   * Id of the node representing the current location — the navigation
   * counterpart to selection. It paints the row as active, opens the branches
   * above it, and scrolls it into view, without consuming `selectedIds`.
   * On web the row gets `aria-current="page"`.
   */
  activeId?: string;
  /**
   * `activeId`, resolved by matching a node's `href` instead. Hand it a
   * pathname and the tree finds the row. Ignored when `activeId` is set.
   */
  activeHref?: string;
  /**
   * Open the branches leading to the active node whenever it changes.
   * Re-opening is keyed on the ancestor set, so a branch the reader collapsed
   * stays collapsed while they move between its children.
   * @default true
   */
  expandToActive?: boolean;
  /**
   * Scroll the active row into view once it becomes visible (web only).
   * @default true
   */
  scrollActiveIntoView?: boolean;
  /**
   * Remember which branches are open across reloads, under this key
   * (`localStorage`, web only). Ignored while expansion is controlled through
   * `expandedIds` — the parent owns the state in that mode.
   */
  persistKey?: string;
  /**
   * Receives the tree's controller: `getNodePath(id)` and
   * `scrollTo(id, { align, animated })`, which opens the branches above a node
   * and scrolls its row into view. Works in the virtualized and the plain
   * render paths; a plain tree on native also needs `scrollRef`.
   * @default undefined
   */
  controllerRef?: React.Ref<TreeController>;
  /**
   * Native only: ref of the `ScrollView` that contains a non-virtualized tree,
   * so `scrollTo` (via `controllerRef`) has something to scroll. Not needed on
   * web (rows use `scrollIntoView`) or when `virtualized` (the tree owns its list).
   * @default undefined
   */
  scrollRef?: React.RefObject<TreeScrollable | null>;
  /**
   * How the active row (`activeId` / `activeHref`) is painted. `'fill'` is the
   * tinted selection fill; `'rail'` is a neutral background with an accent bar
   * on the row's leading edge (it follows the layout direction).
   * @default 'fill'
   */
  activeStyle?: 'fill' | 'rail';
  /** Base color for selection / focus affordances. Defaults to the primary palette. */
  selectionColor?: string;
  /** Accessible name for the tree container */
  accessibilityLabel?: string;
}
