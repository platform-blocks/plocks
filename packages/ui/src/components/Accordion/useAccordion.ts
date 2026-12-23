import { useState } from 'react';

/**
 * Imperative handle for an `Accordion`, created by `useAccordion()` and passed
 * as `<Accordion controller={controller} />`. Every method keeps its identity
 * for the life of the component that created it, and is a no-op (or returns
 * `[]`) while no accordion is mounted with the controller.
 */
export interface AccordionController {
  /**
   * Expands every non-disabled item. With `type="single"` only one item can be
   * open, so this opens the first item (and does nothing if it is already open).
   */
  expandAll: () => void;
  /** Collapses every item. */
  collapseAll: () => void;
  /** Toggles the item with this key, exactly as pressing its header would. */
  toggle: (value: string) => void;
  /** Expands the item with this key (in `single` mode, closing the open one). Disabled and unknown keys are ignored. */
  expand: (value: string) => void;
  /** Collapses the item with this key. Honours `disableCollapse`. */
  collapse: (value: string) => void;
  /** Snapshot of the expanded item keys. */
  getExpandedItems: () => string[];
}

/** What an `Accordion` registers with its controller. @internal */
export type AccordionControllerHandle = AccordionController;

interface Slot {
  current: AccordionControllerHandle | null;
}

const SLOTS = new WeakMap<AccordionController, Slot>();

function createController(): AccordionController {
  const slot: Slot = { current: null };
  const controller: AccordionController = {
    expandAll: () => slot.current?.expandAll(),
    collapseAll: () => slot.current?.collapseAll(),
    toggle: (value) => slot.current?.toggle(value),
    expand: (value) => slot.current?.expand(value),
    collapse: (value) => slot.current?.collapse(value),
    getExpandedItems: () => slot.current?.getExpandedItems() ?? [],
  };
  SLOTS.set(controller, slot);
  return controller;
}

/**
 * Connects a mounted `Accordion` to its controller; returns the disconnect.
 * Controllers that did not come from `useAccordion()` are ignored.
 * @internal
 */
export function attachAccordionController(
  controller: AccordionController,
  handle: AccordionControllerHandle
): () => void {
  const slot = SLOTS.get(controller);
  if (!slot) return () => undefined;
  slot.current = handle;
  return () => {
    if (slot.current === handle) slot.current = null;
  };
}

/**
 * Returns a stable controller for driving an `Accordion` from outside it —
 * "expand all" / "collapse all" buttons, opening a section from a link.
 *
 * Works with `type="single"` and `type="multiple"`, controlled (`expanded` +
 * `onExpandedChange`, which every method calls) or uncontrolled.
 *
 * @example
 * ```tsx
 * const accordion = useAccordion();
 * <Button onPress={accordion.expandAll}>Expand all</Button>
 * <Accordion type="multiple" items={items} controller={accordion} />
 * ```
 */
export function useAccordion(): AccordionController {
  const [controller] = useState(createController);
  return controller;
}
