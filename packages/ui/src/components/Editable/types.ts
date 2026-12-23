import type React from 'react';
import type { TextInputProps, TextStyle, ViewStyle } from 'react-native';

import type { SizeValue } from '../../core/theme/types';
import type { BaseProps } from '../../core/types/base';
import type { IconButtonProps } from '../IconButton';
import type { TextProps } from '../Text';

/** How pressing or focusing the preview starts editing. */
export type EditableActivationMode = 'press' | 'doublePress' | 'focus' | 'none';

export interface EditableProps extends BaseProps<ViewStyle> {
  /** The text (controlled). While editing this is the draft: `onChange` fires on every keystroke. */
  value?: string;
  /** Initial text (uncontrolled). @default '' */
  defaultValue?: string;
  /** Called with the draft on every change — and with the previous text when an edit is cancelled. */
  onChange?: (value: string) => void;
  /** Called with the text when the edit is committed (Enter, the submit trigger, or blur with `submitOnBlur`). */
  onSubmit?: (value: string) => void;
  /** Called when the edit is abandoned (Escape, the cancel trigger, or blur without `submitOnBlur`). The text is reverted first. */
  onCancel?: () => void;
  /** Whether the input is shown (controlled). */
  editing?: boolean;
  /** Start in edit mode (uncontrolled). @default false */
  defaultEditing?: boolean;
  /** Called when edit mode starts or ends. */
  onEditingChange?: (editing: boolean) => void;
  /**
   * What starts editing: a press on the preview, two presses in quick
   * succession, the preview receiving keyboard focus (web; a press elsewhere),
   * or nothing but `Editable.EditTrigger`. On web the preview also starts
   * editing with Enter or Space in every mode except `'none'`.
   * @default 'press'
   */
  activationMode?: EditableActivationMode;
  /** Commit the draft when the input loses focus; when `false`, blur cancels instead. @default true */
  submitOnBlur?: boolean;
  /** Select the whole text when editing starts. @default false */
  selectAllOnFocus?: boolean;
  /** Shown, muted, in the preview and the input while the text is empty. */
  placeholder?: string;
  /** Not editable and dimmed. @default false */
  disabled?: boolean;
  /** Not editable, but shown at full strength. @default false */
  readOnly?: boolean;
  /**
   * Edit in a multi-line input: Enter inserts a line break and Cmd/Ctrl+Enter
   * submits (web and hardware keyboards; elsewhere use a submit trigger or blur).
   * @default false
   */
  multiline?: boolean;
  /** Font size of the preview and the input: a size token or px. @default 'md' */
  size?: SizeValue;
  /** Font weight of the preview and the input. */
  fw?: 'normal' | 'medium' | 'semibold' | 'bold' | TextStyle['fontWeight'];
  /** Font family of the preview and the input. */
  ff?: string;
  /** Accessible name of the input ("Document title"). */
  accessibilityLabel?: string;
  /**
   * Compound parts. Without children the root renders `Editable.Preview` and
   * `Editable.Input`.
   */
  children?: React.ReactNode;
}

/** What `useEditableContext` returns. */
export interface EditableContextValue {
  /** The current text — the draft while editing. */
  value: string;
  /** Whether the input is shown. */
  editing: boolean;
  /** `true` when the text is empty (the preview shows the placeholder). */
  isEmpty: boolean;
  disabled: boolean;
  readOnly: boolean;
  multiline: boolean;
  placeholder: string | undefined;
  /** Replaces the draft (calls `onChange`). */
  setValue: (value: string) => void;
  /** Starts editing. No-op while disabled, read-only or already editing. */
  edit: () => void;
  /** Commits the draft and leaves edit mode. No-op when not editing. */
  submit: () => void;
  /** Reverts the draft and leaves edit mode. No-op when not editing. */
  cancel: () => void;
}

export interface EditablePreviewProps extends Omit<TextProps, 'onPress' | 'value' | 'tx' | 'txParams'> {
  /** Custom display of the value (a formatted version, say). Defaults to the text, or the placeholder when empty. */
  children?: React.ReactNode;
}

/** Every `TextInput` prop except the ones the editable owns (value, multiline, editability). */
export type EditableInputProps = Omit<
  TextInputProps,
  'value' | 'defaultValue' | 'onChangeText' | 'multiline' | 'editable' | 'readOnly'
>;

export interface EditableControlProps extends BaseProps<ViewStyle> {
  /**
   * The triggers, or a function of the editable's state returning them. Without
   * children it renders all three default triggers (each shows itself only in
   * the mode it applies to).
   */
  children?: React.ReactNode | ((context: EditableContextValue) => React.ReactNode);
}

/** Props the trigger passes to the pressable it clones. */
export interface EditableTriggerChildProps {
  onPress?: (...args: never[]) => void;
  onPressIn?: (...args: never[]) => void;
  onPressOut?: (...args: never[]) => void;
  disabled?: boolean;
}

export interface EditableTriggerProps extends Partial<Omit<IconButtonProps, 'onPress' | 'children'>> {
  /**
   * A pressable element to use as the trigger: it is cloned with `onPress`
   * (its own handler still runs first). Without it an `IconButton` is rendered,
   * which takes the rest of these props.
   */
  children?: React.ReactElement<EditableTriggerChildProps>;
}
