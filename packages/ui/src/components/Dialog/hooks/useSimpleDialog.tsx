import { useI18n } from '../../../core/i18n/I18nContext';
import React from 'react';
import { View } from 'react-native';
import { useDialog } from '../DialogContext';
import { Text } from '../../Text';
import { Button } from '../../Button';
import { Flex } from '../../Flex';
import type { DialogAutoFocus } from '../types';
import type { DialogCloseGuard } from '../closeGuard';
import type { SpacingValue } from '../../../core/types/base';

export interface UseSimpleDialogOptions {
  title?: string;
  closable?: boolean;
  backdrop?: boolean;
  backdropClosable?: boolean;
  width?: number;
  height?: number;
  /** Body padding (see `DialogProps.p`); `0` for edge-to-edge content. */
  p?: SpacingValue;
  /** Moves focus into the dialog once it has finished opening. See {@link DialogAutoFocus}. */
  autoFocus?: DialogAutoFocus;
  /** Trap Tab focus inside the dialog and restore it on close (web only, default true). */
  trapFocus?: boolean;
  /** Content pinned to the bottom edge of the dialog (see `DialogProps.footer`). */
  footer?: React.ReactNode;
  /**
   * Close guard, run before every user-initiated close; return or resolve
   * `false` to keep the dialog open. `close(id)` skips it unless called with
   * `{ guarded: true }`.
   */
  onBeforeClose?: DialogCloseGuard;
}

/** `width` / `height` are the friendly spellings of the dialog's `w` / `h`. */
function toDialogOptions({ width, height, ...rest }: UseSimpleDialogOptions) {
  return { ...rest, ...(width !== undefined ? { w: width } : null), ...(height !== undefined ? { h: height } : null) };
}

/**
 * Returns one-call dialog helpers — `modal`, `bottomSheet`, `fullScreen` and
 * `confirm` (each returns the new dialog's id) plus `close(id)` and
 * `closeAll()` — for opening common dialogs without building a `DialogConfig`;
 * like `useDialog()` it never throws, but a `DialogProvider` with a
 * `DialogRenderer` inside must be mounted for anything to show.
 *
 * `modal(content, options)`, `bottomSheet(content, options)` and
 * `fullScreen(content, options)` wrap arbitrary content;
 * `confirm(message, { onConfirm, onCancel, confirmText, cancelText, destructive, variant })` renders
 * a message with Cancel / Confirm buttons that close the dialog; `destructive`
 * colours the confirm button as an error, `variant` opens it as a bottom sheet.
 */
export function useSimpleDialog() {
  const { t } = useI18n();
  const { openDialog, closeDialog, closeAllDialogs } = useDialog();

  const modal = (content: React.ReactNode, options: UseSimpleDialogOptions = {}) => {
    return openDialog({
      variant: 'modal',
      content,
      ...toDialogOptions(options),
    });
  };

  const bottomSheet = (content: React.ReactNode, options: UseSimpleDialogOptions = {}) => {
    return openDialog({
      variant: 'bottomsheet',
      content,
      ...toDialogOptions(options),
    });
  };

  const fullScreen = (content: React.ReactNode, options: UseSimpleDialogOptions = {}) => {
    return openDialog({
      variant: 'fullscreen',
      content,
      backdrop: false, // Default to no backdrop for fullscreen
      ...toDialogOptions(options),
    });
  };

  const confirm = (
    message: string,
    options: UseSimpleDialogOptions & {
      onConfirm?: () => void;
      onCancel?: () => void;
      confirmText?: string;
      cancelText?: string;
      /** The confirm button in the error colour: for an action that deletes or cannot be undone. */
      destructive?: boolean;
      /** `modal` (default) or `bottomsheet`. */
      variant?: 'modal' | 'bottomsheet';
    } = {}
  ) => {
    const {
      onConfirm,
      onCancel,
      confirmText = t('plocks.confirm'),
      cancelText = t('plocks.cancel'),
      destructive = false,
      variant = 'modal',
      ...dialogOptions
    } = options;

    // Assigned before any button can be pressed, so the handlers close this dialog.
    let dialogId = '';
    dialogId = openDialog({
      variant,
      title: t('plocks.confirm'),
      content: (
        <View style={{ gap: 16 }}>
          <Text>{message}</Text>
          <Flex direction="row" gap={12} justify="flex-end">
            <Button
              title={cancelText}
              variant="outline"
              onPress={() => {
                onCancel?.();
                closeDialog(dialogId);
              }}
            />
            <Button
              title={confirmText}
              color={destructive ? 'error' : undefined}
              onPress={() => {
                onConfirm?.();
                closeDialog(dialogId);
              }}
            />
          </Flex>
        </View>
      ),
      ...toDialogOptions(dialogOptions),
    });
    return dialogId;
  };

  return {
    modal,
    bottomSheet,
    fullScreen,
    confirm,
    close: closeDialog,
    closeAll: closeAllDialogs,
  };
}
