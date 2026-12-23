import React, { createContext, useContext, useState, useCallback, ReactNode, useMemo, useEffect } from 'react';
import { DialogCloseOptions, DialogConfig, DialogContextValue } from './types';
import { devError } from '../../core/utils/logger';

// Split contexts for API vs state to minimize re-renders
const DialogApiContext = createContext<Pick<DialogContextValue, 'openDialog' | 'closeDialog' | 'removeDialog' | 'closeAllDialogs'> | null>(null);
const DialogsStateContext = createContext<DialogConfig[] | null>(null);

type DialogApi = Pick<DialogContextValue, 'openDialog' | 'closeDialog' | 'removeDialog' | 'closeAllDialogs'>;

/** Stacking settings of the nearest `DialogProvider`, read by `Dialog` and `DialogRenderer`. */
interface DialogStackConfig {
  maxStackDepth: number;
  withStackTransform: boolean;
  /** Puts a dialog whose guarded close was refused back to open. */
  cancelClose: (id: string) => void;
}

const DEFAULT_STACK_CONFIG: DialogStackConfig = {
  maxStackDepth: 3,
  withStackTransform: false,
  cancelClose: () => {},
};

const DialogStackConfigContext = createContext<DialogStackConfig>(DEFAULT_STACK_CONFIG);

/** Library-internal: the nearest `DialogProvider`'s stacking settings (defaults without one). */
export function useDialogStackConfig(): DialogStackConfig {
  return useContext(DialogStackConfigContext);
}

let dialogApiRef: DialogApi | null = null;
let dialogsStateRef: DialogConfig[] = [];
const pendingDialogOperations: Array<(api: DialogApi) => void> = [];
let pendingDialogIdCounter = 0;

function enqueueDialogOperation(operation: (api: DialogApi) => void) {
  pendingDialogOperations.push(operation);
  notifyDialogListeners();
}

function flushPendingDialogOperations() {
  if (!dialogApiRef) return;
  while (pendingDialogOperations.length > 0) {
    const operation = pendingDialogOperations.shift();
    try {
      operation?.(dialogApiRef);
    } catch (error) {
      devError('[dialog] queued operation failed', error);
    }
  }
}

function ensureDialogId(providedId?: string) {
  if (providedId) return providedId;
  pendingDialogIdCounter += 1;
  return `pending-dialog-${Date.now()}-${pendingDialogIdCounter}`;
}

const dialogBridge: DialogContextValue = {
  dialogs: dialogsStateRef,
  openDialog: (config: Omit<DialogConfig, 'id'> & { id?: string }) => {
    const id = ensureDialogId(config.id);
    const payload = { ...config, id } as DialogConfig;
    if (dialogApiRef) {
      return dialogApiRef.openDialog(payload);
    }
    enqueueDialogOperation(api => api.openDialog(payload));
    return id;
  },
  closeDialog: (id: string, options?: DialogCloseOptions) => {
    if (dialogApiRef) {
      dialogApiRef.closeDialog(id, options);
      return;
    }
    enqueueDialogOperation(api => api.closeDialog(id, options));
  },
  removeDialog: (id: string) => {
    if (dialogApiRef) {
      dialogApiRef.removeDialog(id);
      return;
    }
    enqueueDialogOperation(api => api.removeDialog(id));
  },
  closeAllDialogs: () => {
    if (dialogApiRef) {
      dialogApiRef.closeAllDialogs();
      return;
    }
    enqueueDialogOperation(api => api.closeAllDialogs());
  }
};

const dialogApiBridge: DialogApi = {
  openDialog: (config) => dialogBridge.openDialog(config),
  closeDialog: (id, options) => dialogBridge.closeDialog(id, options),
  removeDialog: (id) => dialogBridge.removeDialog(id),
  closeAllDialogs: () => dialogBridge.closeAllDialogs(),
};

type DialogRequestListener = () => void;

const dialogRequestListeners = new Set<DialogRequestListener>();
let pendingDialogRequest = false;

function notifyDialogListeners() {
  if (dialogRequestListeners.size === 0) {
    pendingDialogRequest = true;
    return;
  }

  pendingDialogRequest = false;
  dialogRequestListeners.forEach(listener => {
    try {
      listener();
    } catch (error) {
      devError('[dialog] listener error', error);
    }
  });
}

export function onDialogsRequested(listener: DialogRequestListener) {
  dialogRequestListeners.add(listener);
  if (pendingDialogRequest) {
    pendingDialogRequest = false;
    listener();
  }
  return () => {
    dialogRequestListeners.delete(listener);
  };
}

export interface DialogProviderProps {
  children: ReactNode;
  /**
   * Keep dialogs that are covered by a later one mounted and visible behind
   * it, each scaled down and nudged up a step (modal and bottom-sheet
   * variants). Off, only the topmost dialog renders, as before.
   * @default false
   */
  withStackTransform?: boolean;
  /**
   * With `withStackTransform`: how many stacked dialogs stay visible, the top
   * one included. Deeper ones stay mounted but hidden.
   * @default 3
   */
  maxStackDepth?: number;
}

export function DialogProvider({ children, withStackTransform = false, maxStackDepth = 3 }: DialogProviderProps) {
  const [dialogs, setDialogs] = useState<DialogConfig[]>([]);

  const openDialog = useCallback((config: Omit<DialogConfig, 'id'> & { id?: string }) => {
    const id = config.id ?? Math.random().toString(36).slice(2, 11);
    const dialogConfig: DialogConfig = {
      id,
      closable: true,
      backdrop: true,
      backdropClosable: true,
      ...config,
    } as DialogConfig;

    setDialogs(prev => [...prev, dialogConfig]);
    return id;
  }, []);

  const closeDialog = useCallback((id: string, options?: DialogCloseOptions) => {
    setDialogs(prev => prev.map(dialog => 
      dialog.id === id 
        ? { ...dialog, isClosing: true, closeGuarded: options?.guarded === true }
        : dialog
    ));
  }, []);

  const cancelClose = useCallback((id: string) => {
    setDialogs(prev => prev.map(dialog =>
      dialog.id === id && dialog.isClosing
        ? { ...dialog, isClosing: false, closeGuarded: false }
        : dialog
    ));
  }, []);

  const stackConfig = useMemo<DialogStackConfig>(
    () => ({ maxStackDepth, withStackTransform, cancelClose }),
    [maxStackDepth, withStackTransform, cancelClose]
  );

  const removeDialog = useCallback((id: string) => {
    setDialogs(prev => {
      const dialog = prev.find(d => d.id === id);
      if (dialog?.onClose) {
        dialog.onClose();
      }
      return prev.filter(d => d.id !== id);
    });
  }, []);

  const closeAllDialogs = useCallback(() => {
    setDialogs(prev => {
      prev.forEach(dialog => {
        if (dialog.onClose) {
          dialog.onClose();
        }
      });
      return [];
    });
  }, []);

  const apiValue = useMemo(() => ({
    openDialog,
    closeDialog,
    removeDialog,
    closeAllDialogs,
  }), [openDialog, closeDialog, removeDialog, closeAllDialogs]);

  useEffect(() => {
    dialogsStateRef = dialogs;
    dialogBridge.dialogs = dialogs;
  }, [dialogs]);

  useEffect(() => {
    dialogApiRef = apiValue;
    flushPendingDialogOperations();
    return () => {
      if (dialogApiRef === apiValue) {
        dialogApiRef = null;
        dialogsStateRef = [];
        dialogBridge.dialogs = [];
      }
    };
  }, [apiValue]);

  return (
    <DialogApiContext.Provider value={apiValue}>
      <DialogsStateContext.Provider value={dialogs}>
        <DialogStackConfigContext.Provider value={stackConfig}>
          {children}
        </DialogStackConfigContext.Provider>
      </DialogsStateContext.Provider>
    </DialogApiContext.Provider>
  );
}

/**
 * Returns the nearest `DialogProvider`'s full dialog API — the open `dialogs`
 * list plus `openDialog`, `closeDialog`, `removeDialog` and `closeAllDialogs` —
 * and never throws: outside a provider it returns a global bridge that queues
 * calls until one mounts.
 *
 * Kept for back-compat; it re-renders whenever the dialog list changes, so a
 * component that only opens or closes dialogs should use `useDialogApi()`, and
 * one that only reads the list `useDialogs()`.
 */
export function useDialog(): DialogContextValue {
  const api = useContext(DialogApiContext);
  const dialogs = useContext(DialogsStateContext);
  useEffect(() => {
    if (!api || !dialogs) {
      notifyDialogListeners();
    }
  }, [api, dialogs]);
  const value = useMemo<DialogContextValue | null>(
    () => (api && dialogs ? { dialogs, ...api } : null),
    [api, dialogs]
  );
  return value ?? dialogBridge;
}

/**
 * Returns just the dialog actions (`openDialog`, `closeDialog`, `removeDialog`,
 * `closeAllDialogs`) of the nearest `DialogProvider` without subscribing to the
 * dialog list, so opening a dialog doesn't re-render the caller; outside a
 * provider it returns a bridge that queues calls until one mounts.
 */
export function useDialogApi() {
  const api = useContext(DialogApiContext);
  useEffect(() => {
    if (!api) {
      notifyDialogListeners();
    }
  }, [api]);
  return api ?? dialogApiBridge;
}

/**
 * Returns the nearest `DialogProvider`'s open dialogs (`DialogConfig[]`, in
 * the order they were opened) and re-renders when the list changes — for
 * custom dialog renderers and "is anything open?" checks; outside a provider
 * it returns a non-reactive snapshot (empty when none is mounted) instead of
 * throwing.
 */
export function useDialogs() {
  const dialogs = useContext(DialogsStateContext);
  useEffect(() => {
    if (!dialogs) {
      notifyDialogListeners();
    }
  }, [dialogs]);
  return dialogs ?? dialogsStateRef;
}
