import { createContext, useCallback, useContext, useEffect, useMemo, useRef } from 'react';

import { useLatestCallback } from '../../core/hooks/useLatestCallback';
import { devWarn } from '../../core/utils/logger';
import type { LayerDismissReason } from '../../core/overlay/layerStack';

/**
 * What asked a dialog (or drawer) to close.
 * - `close-button` — the built-in close button
 * - `escape-key` — Escape (web)
 * - `backdrop-press` — a press on the scrim
 * - `swipe` — swipe-to-dismiss (bottom sheet, drawer)
 * - `back-button` — Android hardware back
 * - `programmatic` — an owner's `close(id, { guarded: true })`
 */
export type DialogCloseReason =
  | 'close-button'
  | 'escape-key'
  | 'backdrop-press'
  | 'swipe'
  | 'back-button'
  | 'programmatic';

/**
 * Decides whether a close request may go ahead. Return (or resolve) `false` to
 * keep the dialog open; anything else lets it close.
 */
export type DialogCloseGuard = (reason: DialogCloseReason) => boolean | Promise<boolean>;

/** `allowed` / `denied` were settled synchronously; `pending` is waiting on a promise; `ignored` lost to one. */
export type CloseGuardStatus = 'allowed' | 'denied' | 'pending' | 'ignored';

interface CloseGuardRegistry {
  register: (guard: DialogCloseGuard) => () => void;
}

/** The nearest dialog's guard registry; null outside a dialog. */
export const CloseGuardContext = createContext<CloseGuardRegistry | null>(null);

/**
 * Registers a close guard with the nearest `Dialog` / `Drawer` from any
 * descendant, e.g. a form that wants to confirm before unsaved edits are lost.
 * The guard runs before every user-initiated close (close button, Escape,
 * backdrop press, swipe, Android back); returning or resolving `false` keeps
 * the dialog open. Several guards — and the dialog's own `onBeforeClose` —
 * must all allow the close. Pass `null` to switch the guard off. Outside a
 * dialog the hook does nothing.
 *
 * @example
 * useDialogCloseGuard(dirty ? () => confirmDiscard() : null);
 */
export function useDialogCloseGuard(guard: DialogCloseGuard | null | undefined): void {
  const registry = useContext(CloseGuardContext);
  const latest = useLatestCallback(guard ?? undefined);
  const enabled = typeof guard === 'function';

  useEffect(() => {
    if (!registry || !enabled) return undefined;
    return registry.register((reason) => latest(reason) ?? true);
  }, [registry, enabled, latest]);
}

function isThenable(value: unknown): value is Promise<boolean> {
  return !!value && typeof (value as { then?: unknown }).then === 'function';
}

export interface CloseGuardController {
  /** Context value for `CloseGuardContext.Provider` around the dialog content. */
  registry: CloseGuardRegistry;
  /**
   * Runs every guard for `reason`. `onAllow` is called once all of them allow
   * (synchronously when none is async), `onDeny` when one refuses. While an
   * async guard is pending, further calls are ignored.
   */
  run: (reason: DialogCloseReason, onAllow: () => void, onDeny?: () => void) => CloseGuardStatus;
  /** Drops a pending verdict (the dialog closed or unmounted meanwhile). */
  reset: () => void;
}

/**
 * The close-guard half of a dialog: collects the guards its descendants
 * register through `useDialogCloseGuard`, plus its own `onBeforeClose`, and
 * runs them before a close. Shared by Dialog and Drawer.
 */
export function useCloseGuardController(onBeforeClose?: DialogCloseGuard): CloseGuardController {
  const guardsRef = useRef(new Set<DialogCloseGuard>());
  const pendingRef = useRef(false);
  const generationRef = useRef(0);
  const own = useLatestCallback(onBeforeClose);

  const registry = useMemo<CloseGuardRegistry>(() => ({
    register: (guard) => {
      guardsRef.current.add(guard);
      return () => {
        guardsRef.current.delete(guard);
      };
    },
  }), []);

  const reset = useCallback(() => {
    generationRef.current += 1;
    pendingRef.current = false;
  }, []);

  const run = useCallback(
    (reason: DialogCloseReason, onAllow: () => void, onDeny?: () => void): CloseGuardStatus => {
      if (pendingRef.current) return 'ignored';

      const pending: Promise<boolean>[] = [];
      const guards: DialogCloseGuard[] = [(r) => own(r) ?? true, ...guardsRef.current];
      for (const guard of guards) {
        let verdict: boolean | Promise<boolean>;
        try {
          verdict = guard(reason);
        } catch (error) {
          devWarn('[Dialog] close guard threw; keeping the dialog open', error);
          verdict = false;
        }
        if (verdict === false) {
          onDeny?.();
          return 'denied';
        }
        if (isThenable(verdict)) pending.push(verdict);
      }

      if (pending.length === 0) {
        onAllow();
        return 'allowed';
      }

      pendingRef.current = true;
      const generation = ++generationRef.current;
      Promise.all(pending).then(
        (verdicts) => verdicts.every((verdict) => verdict !== false),
        (error) => {
          devWarn('[Dialog] close guard rejected; keeping the dialog open', error);
          return false;
        }
      ).then((allowed) => {
        if (generation !== generationRef.current) return;
        pendingRef.current = false;
        if (allowed) onAllow();
        else onDeny?.();
      });
      return 'pending';
    },
    [own]
  );

  useEffect(() => reset, [reset]);

  return useMemo(() => ({ registry, run, reset }), [registry, run, reset]);
}

/** The layer stack's dismiss reasons, as dialog close reasons. */
export function closeReasonFromLayer(reason: LayerDismissReason): DialogCloseReason {
  if (reason === 'back-button') return 'back-button';
  if (reason === 'outside-press') return 'backdrop-press';
  return 'escape-key';
}
