import React, { Fragment, cloneElement, isValidElement, useEffect, useMemo } from 'react';
import type { ReactElement, ReactNode } from 'react';
import { View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';

import { useIsomorphicLayoutEffect } from '../../core/hooks/useIsomorphicLayoutEffect';
import { useLayerStack } from '../../core/overlay/useLayer';
import { useBreakpointValues, useViewport } from '../../core/responsive';
import type { BreakpointKey } from '../../core/theme/tokens';

// --- fullScreenBelow --------------------------------------------------------------------

/**
 * True while the viewport is narrower than `breakpoint` — a theme breakpoint
 * name (`'sm'`) or a width in px. `undefined` is never below.
 */
export function useIsBelowBreakpoint(breakpoint: BreakpointKey | number | undefined): boolean {
  const values = useBreakpointValues();
  const { width } = useViewport();
  if (breakpoint === undefined || breakpoint === null) return false;
  const min = typeof breakpoint === 'number' ? breakpoint : values[breakpoint];
  return typeof min === 'number' && width < min;
}

// --- footer slot ------------------------------------------------------------------------

export interface DialogFooterProps {
  /** Footer content, usually the dialog's actions. */
  children?: ReactNode;
  /** Style overrides for the footer bar. */
  style?: StyleProp<ViewStyle>;
}

/**
 * The footer of a `Dialog` / `Drawer`, as a compound part: a direct child
 * `<Dialog.Footer>` is lifted out of the scrolling body and pinned to the
 * bottom edge, exactly like the `footer` prop. Rendered anywhere else it is a
 * plain view.
 */
export function DialogFooter({ children, style }: DialogFooterProps) {
  return <View style={style}>{children}</View>;
}
DialogFooter.displayName = 'Dialog.Footer';

function isFooterElement(node: unknown): node is ReactElement<DialogFooterProps> {
  return isValidElement(node) && node.type === DialogFooter;
}

/** How deep `<Dialog.Footer>` is looked for: through fragments and arrays of composed content. */
const MAX_SLOT_DEPTH = 5;

/**
 * `children` with its first `<Dialog.Footer>` blanked out, in place: the
 * element becomes `null` where it stood, so everything beside it keeps its
 * position (and with it its state) whether the footer is rendered or not.
 * Returns the same value when there is no footer in it.
 */
function liftFooter(
  children: ReactNode,
  found: { element: ReactElement<DialogFooterProps> | null },
  depth = 0
): ReactNode {
  if (found.element) return children;
  if (isFooterElement(children)) {
    found.element = children;
    return null;
  }
  if (depth >= MAX_SLOT_DEPTH) return children;
  if (Array.isArray(children)) {
    let next: ReactNode[] | null = null;
    for (let i = 0; i < children.length; i += 1) {
      const lifted = liftFooter(children[i] as ReactNode, found, depth + 1);
      if (lifted !== children[i]) {
        next = next ?? children.slice();
        next[i] = lifted;
      }
    }
    return next ?? children;
  }
  if (isValidElement(children) && children.type === Fragment) {
    const inner = (children.props as { children?: ReactNode }).children;
    const lifted = liftFooter(inner, found, depth + 1);
    if (lifted === inner) return children;
    // Same fragment (and key) around the remaining children.
    return Array.isArray(lifted)
      ? cloneElement(children as ReactElement<{ children?: ReactNode }>, undefined, ...lifted)
      : cloneElement(children as ReactElement<{ children?: ReactNode }>, undefined, lifted);
  }
  return children;
}

export interface FooterSlot {
  /** The children without the footer part. */
  body: ReactNode;
  /** Footer content, from a `<Dialog.Footer>` child, else null. */
  footer: ReactNode;
  /** `style` of the `<Dialog.Footer>` child. */
  footerStyle?: StyleProp<ViewStyle>;
}

/**
 * Splits a `<Dialog.Footer>` out of `children`. When there is none, `body` is
 * `children` itself, untouched. When there is one, `body` has the same shape
 * as `children` with `null` in the footer's place, so the rest of the content
 * is not remounted when the footer is added or removed at runtime (e.g.
 * `{dirty && <Dialog.Footer>…</Dialog.Footer>}`).
 */
export function splitFooter(children: ReactNode): FooterSlot {
  const found: { element: ReactElement<DialogFooterProps> | null } = { element: null };
  const body = liftFooter(children, found);
  const footerElement = found.element;
  if (!footerElement) return { body: children, footer: null };
  return {
    body,
    footer: footerElement.props.children ?? null,
    footerStyle: footerElement.props.style,
  };
}

/** Memoised `splitFooter`. */
export function useFooterSlot(children: ReactNode): FooterSlot {
  return useMemo(() => splitFooter(children), [children]);
}

// --- dialog stack -----------------------------------------------------------------------

/** Layer ids of the open dialogs, so one can count how many sit above it. */
const dialogLayerIds = new Set<string>();

/**
 * How many open dialogs are stacked above the dialog whose layer is `layerId`
 * (0 for the topmost). Must be called *before* the dialog's `useLayer`, so its
 * id is known as a dialog by the time the layer stack announces it.
 */
export function useDialogStackDepth(layerId: string, active: boolean): number {
  useIsomorphicLayoutEffect(() => {
    if (!active) return undefined;
    dialogLayerIds.add(layerId);
    return () => {
      dialogLayerIds.delete(layerId);
    };
  }, [layerId, active]);
  // Belt and braces for a layer that unmounts without its layout cleanup running.
  useEffect(() => () => {
    dialogLayerIds.delete(layerId);
  }, [layerId]);

  const stack = useLayerStack();
  if (!active) return 0;
  const index = stack.indexOf(layerId);
  if (index === -1) return 0;
  let above = 0;
  for (let i = index + 1; i < stack.length; i += 1) {
    if (dialogLayerIds.has(stack[i])) above += 1;
  }
  return above;
}
