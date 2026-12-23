import { hasDOM, isWeb } from '../../core/platform';
import { warnOnce } from '../../core/utils/logger';
import { measureElement } from '../../core/utils/positioning-enhanced';
import type { TourRect, TourScrollRef, TourStep } from './types';

/** A mounted `Tour.Target`. */
export interface TourTargetEntry {
  ref: { readonly current: unknown };
  scrollRef?: TourScrollRef;
}

/** Targets that name no tour: any tour may use them. */
const SHARED = '';

// Targets live anywhere in the app while `<Tour>` sits near the root, so the
// two can't always share a React context; ids are looked up in this module
// store, one map per tour (keyed by the tour's id) plus one for shared targets.
const scopes = new Map<string, Map<string, TourTargetEntry[]>>();
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((listener) => listener());

/**
 * Registers a target under `id`; the returned function removes it. With a
 * `tour` id only that tour resolves it; without one it is shared by every
 * tour. Among duplicates in one scope the last one mounted wins.
 */
export function registerTourTarget(id: string, entry: TourTargetEntry, tour?: string | null): () => void {
  const scope = tour ?? SHARED;
  let targets = scopes.get(scope);
  if (!targets) scopes.set(scope, (targets = new Map()));
  const list = [...(targets.get(id) ?? []), entry];
  targets.set(id, list);
  if (!tour && list.length > 1) {
    warnOnce(`tour.duplicate-target.${id}`, `[Tour] ${list.length} mounted Tour.Target elements share the id "${id}" and none names a tour; the last one mounted is used. Give them distinct ids, or scope them with the \`tour\` prop.`);
  }
  emit();
  return () => {
    const current = scopes.get(scope);
    const rest = (current?.get(id) ?? []).filter((item) => item !== entry);
    if (rest.length) current?.set(id, rest);
    else current?.delete(id);
    if (current && current.size === 0) scopes.delete(scope);
    emit();
  };
}

/**
 * The mounted target registered under `id` for the tour `tour`: one of the
 * tour's own targets if it has any, else a shared one. Targets that belong to
 * another tour are never returned.
 */
export function getTourTarget(id: string, tour?: string | null): TourTargetEntry | undefined {
  const own = tour ? scopes.get(tour)?.get(id) : undefined;
  const list = own?.length ? own : scopes.get(SHARED)?.get(id);
  return list?.[list.length - 1];
}

/** Tells open tours that a target may have moved or resized. */
export function notifyTourTargets(): void {
  emit();
}

/** Subscribes to targets mounting, unmounting, laying out and being reported as moved. */
export function subscribeTourTargets(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

interface WindowMeasurable {
  measureInWindow: (callback: (x: number, y: number, width: number, height: number) => void) => void;
}

const canMeasureInWindow = (node: unknown): node is WindowMeasurable =>
  typeof node === 'object' && node !== null && typeof (node as Partial<WindowMeasurable>).measureInWindow === 'function';

const usable = (rect: TourRect | null): TourRect | null =>
  rect && Number.isFinite(rect.x) && Number.isFinite(rect.y) && (rect.width > 0 || rect.height > 0) ? rect : null;

/** Window rect of a host node: `getBoundingClientRect` on web, `measureInWindow` on native. `null` when it has no box. */
export function measureNode(node: unknown): Promise<TourRect | null> {
  if (!node) return Promise.resolve(null);
  if (isWeb) return measureElement({ current: node }).then(usable);
  if (!canMeasureInWindow(node)) return Promise.resolve(null);
  return new Promise((resolve) => {
    node.measureInWindow((x, y, width, height) => resolve(usable({ x, y, width, height })));
  });
}

/** The DOM element a step points at through a selector or function (web only). */
export function resolveWebElement(target: TourStep['target']): Element | null {
  if (!hasDOM || target == null) return null;
  try {
    return typeof target === 'function' ? target() : document.querySelector(target);
  } catch {
    return null; // an id that isn't a valid selector
  }
}

/** The node to measure for a step of the tour `tour`: its `Tour.Target`, else (web) an element. */
export function resolveTargetNode(target: TourStep['target'], tour?: string | null): unknown {
  if (target == null) return null;
  if (typeof target === 'string') {
    const node = getTourTarget(target, tour)?.ref.current;
    if (node) return node;
  }
  return resolveWebElement(target);
}
