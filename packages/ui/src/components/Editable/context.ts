import { createContext, useContext } from 'react';
import type { RefObject } from 'react';
import type { TextInput, TextStyle, View } from 'react-native';

import type { SizeValue } from '../../core/theme/types';
import type { EditableActivationMode, EditableContextValue } from './types';

export type EditableEndReason = 'keyboard' | 'trigger' | 'blur' | 'api';

/** Wiring between the parts that consumers do not need. */
export interface EditableInternalContextValue {
  activationMode: EditableActivationMode;
  submitOnBlur: boolean;
  selectAllOnFocus: boolean;
  size: SizeValue;
  fontWeight: TextStyle['fontWeight'] | undefined;
  fontFamily: string | undefined;
  inputLabel: string | undefined;
  rootRef: RefObject<View | null>;
  inputRef: RefObject<TextInput | null>;
  previewRef: RefObject<View | null>;
  editTriggerRef: RefObject<View | null>;
  /** True while a trigger is being pressed, so the blur it causes is not an "outside" blur. */
  interactingRef: RefObject<boolean>;
  /** True while focus is being handed back to the preview, so `activationMode="focus"` does not reopen it. */
  restoringFocusRef: RefObject<boolean>;
  /** Read synchronously in event handlers (state may be a render behind). */
  editingRef: RefObject<boolean>;
  end: (commit: boolean, reason: EditableEndReason) => void;
}

export const EditableContext = createContext<EditableContextValue | null>(null);
export const EditableInternalContext = createContext<EditableInternalContextValue | null>(null);

/**
 * The state and actions of the surrounding `Editable`, for custom parts:
 * `const { editing, value, edit, submit, cancel } = useEditableContext()`.
 */
export function useEditableContext(): EditableContextValue {
  const context = useContext(EditableContext);
  if (!context) {
    throw new Error('useEditableContext must be used inside <Editable>.');
  }
  return context;
}

/** @internal */
export function useEditableInternals(part: string): EditableInternalContextValue {
  const context = useContext(EditableInternalContext);
  if (!context) {
    throw new Error(`<${part}> must be rendered inside <Editable>.`);
  }
  return context;
}
