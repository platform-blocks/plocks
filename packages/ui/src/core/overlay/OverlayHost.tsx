import React from 'react';
import type { ReactNode } from 'react';

import { OverlayProvider, useOverlayApi } from '../providers/OverlayProvider';
import type { OverlayApiValue } from '../providers/OverlayProvider';
import { useIsomorphicLayoutEffect } from '../hooks/useIsomorphicLayoutEffect';
import { getLayerStackSnapshot } from './layerStack';
import { OverlayRenderer } from '../providers/OverlayRenderer';

export interface OverlayHostProps {
  children?: ReactNode;
  /**
   * Id of the modal layer this host belongs to (its `useLayer` id). With it
   * the host is listed as an open modal host, so a viewport layer opened
   * elsewhere in the app while this modal is up (a non-modal `Drawer`) can
   * render in the topmost one, above the modal, instead of at the app root
   * behind it. See {@link getTopOverlayHost}.
   */
  layerId?: string;
}

// --- open modal hosts -------------------------------------------------------------------

interface HostEntry {
  api: OverlayApiValue;
  layerId: string;
}

const hostEntries: HostEntry[] = [];
const hostSubscribers = new Set<() => void>();

function notifyHosts(): void {
  hostSubscribers.forEach((listener) => listener());
}

/** Lists `api` as the overlay host of modal layer `layerId`; returns the unregister function. */
export function registerOverlayHost(api: OverlayApiValue, layerId: string): () => void {
  const entry: HostEntry = { api, layerId };
  hostEntries.push(entry);
  notifyHosts();
  return () => {
    const index = hostEntries.indexOf(entry);
    if (index === -1) return;
    hostEntries.splice(index, 1);
    notifyHosts();
  };
}

/**
 * The overlay host of the topmost open modal that has one (a `Dialog`, a
 * modal `Drawer`), going by the layer stack, or null when no such modal is
 * open. Content opened through it renders inside that modal's window: above
 * it on iOS / Android, where a root-level view always sits behind a native
 * Modal, and inside its DOM (and focus trap) on web.
 */
export function getTopOverlayHost(): OverlayApiValue | null {
  if (hostEntries.length === 0) return null;
  const stack = getLayerStackSnapshot();
  let top: HostEntry | null = null;
  let topIndex = -1;
  for (const entry of hostEntries) {
    const index = stack.indexOf(entry.layerId);
    if (index > topIndex) {
      top = entry;
      topIndex = index;
    }
  }
  return top ? top.api : null;
}

/** True while `api` belongs to a mounted, registered modal host. */
export function isOverlayHostOpen(api: OverlayApiValue): boolean {
  return hostEntries.some((entry) => entry.api === api);
}

export function subscribeOverlayHosts(listener: () => void): () => void {
  hostSubscribers.add(listener);
  return () => {
    hostSubscribers.delete(listener);
  };
}

/** Test helper: forgets every registered host. */
export function __resetOverlayHostsForTests(): void {
  hostEntries.length = 0;
  notifyHosts();
}

function HostRegistration({ layerId }: { layerId: string }) {
  const api = useOverlayApi();
  useIsomorphicLayoutEffect(() => registerOverlayHost(api, layerId), [api, layerId]);
  return null;
}

/**
 * A nested overlay host for modal surfaces (Dialog, Drawer, DropdownSheet, a
 * custom RN `Modal`).
 *
 * Floating content — popovers, menus, selects, tooltips — opened from inside
 * the modal renders into this host instead of the app root's, so it lives in
 * the modal's window:
 * - native: it stacks above the modal (a root-level overlay would sit in the
 *   window *behind* the Modal, and iOS can't present a second Modal from
 *   outside the first);
 * - web: it stays inside the modal's DOM, so react-native-web's modal focus
 *   trap doesn't pull focus out of it.
 *
 * Render it as (or directly inside) the root of the modal's content. It adds
 * no wrapper view, so layout is unchanged. Components pick the nearest host
 * automatically.
 *
 * @example
 * <Modal visible={opened} transparent onRequestClose={handleModalRequestClose}>
 *   <OverlayHost>
 *     <DialogCard>…<Popover>…</Popover></DialogCard>
 *   </OverlayHost>
 * </Modal>
 */
export function OverlayHost({ children, layerId }: OverlayHostProps) {
  return (
    <OverlayProvider>
      {children}
      {layerId ? <HostRegistration layerId={layerId} /> : null}
      <OverlayRenderer hosted />
    </OverlayProvider>
  );
}
