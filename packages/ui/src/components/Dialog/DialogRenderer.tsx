import React from 'react';
import { Dialog } from './Dialog';
import { useDialog, useDialogStackConfig } from './DialogContext';
import type { DialogConfig } from './types';

interface ProviderDialogProps {
  dialog: DialogConfig;
  onRemove: (id: string) => void;
  onCloseDenied: (id: string) => void;
  /** The dialogs opened after this one, rendered inside it so they present above it. */
  stacked?: React.ReactNode;
}

function ProviderDialog({ dialog, onRemove, onCloseDenied, stacked }: ProviderDialogProps) {
  return (
    <Dialog
      opened
      variant={dialog.variant}
      title={dialog.title}
      accessibilityLabel={dialog.accessibilityLabel}
      closable={dialog.closable}
      bottomSheetSwipeZone={dialog.bottomSheetSwipeZone}
      backdrop={dialog.backdrop}
      backdropClosable={dialog.backdropClosable}
      shouldClose={dialog.isClosing}
      shouldCloseGuarded={dialog.closeGuarded}
      onCloseDenied={() => onCloseDenied(dialog.id)}
      onBeforeClose={dialog.onBeforeClose}
      onClose={() => onRemove(dialog.id)}
      w={dialog.w}
      h={dialog.h}
      radius={dialog.radius}
      style={dialog.style}
      p={dialog.p}
      showHeader={dialog.showHeader}
      titleProps={dialog.titleProps}
      autoFocus={dialog.autoFocus}
      trapFocus={dialog.trapFocus}
      footer={dialog.footer}
      stickyHeader={dialog.stickyHeader}
      stickyFooter={dialog.stickyFooter}
      scrollable={dialog.scrollable}
      fullScreenBelow={dialog.fullScreenBelow}
      snapPoints={dialog.snapPoints}
      activeSnapPoint={dialog.activeSnapPoint}
      defaultActiveSnapPoint={dialog.defaultActiveSnapPoint}
      onActiveSnapPointChange={dialog.onActiveSnapPointChange}
      withHandle={dialog.withHandle}
      handlePosition={dialog.handlePosition}
    >
      {stacked === undefined ? dialog.content : <>{dialog.content}{stacked}</>}
    </Dialog>
  );
}

/**
 * Renders the dialogs opened through `useDialog()` / `useSimpleDialog()`.
 * Mount it once inside the `DialogProvider`.
 *
 * By default only the topmost dialog renders. With the provider's
 * `withStackTransform`, every open dialog stays mounted: each later one is
 * rendered inside the one before it (iOS cannot present a second Modal beside
 * the first, only from within it), and the covered ones step back behind it.
 */
export function DialogRenderer() {
  const { dialogs, removeDialog } = useDialog();
  const { withStackTransform, cancelClose } = useDialogStackConfig();

  if (dialogs.length === 0) return null;

  if (!withStackTransform) {
    // Only the topmost dialog renders: iOS cannot present a second Modal next to
    // the first, and the layer stack gives Escape / back to the top one anyway.
    const topDialog = dialogs[dialogs.length - 1];
    return <ProviderDialog dialog={topDialog} onRemove={removeDialog} onCloseDenied={cancelClose} />;
  }

  // Innermost (topmost) first, each wrapped by the dialog opened before it.
  let chain: React.ReactNode = null;
  for (let i = dialogs.length - 1; i >= 0; i -= 1) {
    const dialog = dialogs[i];
    chain = (
      <ProviderDialog
        key={dialog.id}
        dialog={dialog}
        onRemove={removeDialog}
        onCloseDenied={cancelClose}
        stacked={chain}
      />
    );
  }
  return <>{chain}</>;
}
