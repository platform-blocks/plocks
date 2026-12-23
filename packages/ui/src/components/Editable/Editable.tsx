import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import type {
  BlurEvent,
  SubmitBehavior,
  TextInputKeyPressEvent,
  TextInputSubmitEditingEvent,
  TextStyle,
  ViewStyle,
} from 'react-native';

import { a11yProps } from '../../core/accessibility/a11yProps';
import { factory, withStatics } from '../../core/factory';
import { isWeb, webProps, webStyle } from '../../core/platform';
import type { WebKeyboardEvent } from '../../core/platform';
import { resolveAccentColor } from '../../core/theme/resolveColors';
import { useTheme } from '../../core/theme/ThemeProvider';
import { resolveFontSize, resolveLineHeight } from '../../core/theme/tokens';
import { mergeRefs, useMergedRef } from '../../core/utils/mergeRefs';
import { extractStyleProps, useStyleProps } from '../../core/utils/spacing';
import { useControllableState } from '../../hooks/useControllableState';
import { IconButton } from '../IconButton';
import { Text } from '../Text';
import {
  EditableContext,
  EditableInternalContext,
  useEditableContext,
  useEditableInternals,
  type EditableEndReason,
  type EditableInternalContextValue,
} from './context';
import type {
  EditableContextValue,
  EditableControlProps,
  EditableInputProps,
  EditablePreviewProps,
  EditableProps,
  EditableTriggerChildProps,
  EditableTriggerProps,
} from './types';

/** Two presses within this window count as a double press. */
const DOUBLE_PRESS_MS = 300;

const FONT_WEIGHTS: Record<string, TextStyle['fontWeight']> = {
  normal: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
};

// The library's text inputs opt out of the global focus outline; the input
// draws an underline in the accent color instead.
const PLOCKS_INPUT_DATASET = { plocksInput: 'true' } as const;
const TEXT_CURSOR = webStyle({ cursor: 'text' });
const NO_OUTLINE = webStyle({ outlineStyle: 'none' });

type Focusable = { focus?: () => void } | null;
type SelectableNode = { setSelectionRange?: (start: number, end: number) => void } | null;

// ---------------------------------------------------------------------------
// Preview
// ---------------------------------------------------------------------------

/**
 * The text while not editing; pressing it (per `activationMode`) starts
 * editing. Shows the placeholder, muted, when the text is empty. Renders
 * nothing while editing.
 */
export const EditablePreview = factory<{ props: EditablePreviewProps; ref: View }>((props, ref) => {
  const { styleProps, otherProps } = extractStyleProps(props);
  const { children, style, testID, accessibilityLabel, ...textProps } = otherProps;
  const spacing = useStyleProps(styleProps);
  const { value, editing, isEmpty, disabled, readOnly, placeholder, edit } = useEditableContext();
  const internals = useEditableInternals('Editable.Preview');
  const { activationMode, size, fontWeight, fontFamily, previewRef, restoringFocusRef } = internals;
  const theme = useTheme();
  const lastPressRef = useRef(0);
  const mergedRef = useMergedRef<View>(previewRef, ref);

  const interactive = activationMode !== 'none' && !disabled && !readOnly;

  const handlePress = useCallback(() => {
    if (activationMode !== 'doublePress') {
      edit();
      return;
    }
    const now = Date.now();
    if (now - lastPressRef.current <= DOUBLE_PRESS_MS) {
      lastPressRef.current = 0;
      edit();
    } else {
      lastPressRef.current = now;
    }
  }, [activationMode, edit]);

  const handleFocus = useCallback(() => {
    if (!restoringFocusRef.current) edit();
  }, [edit, restoringFocusRef]);

  // Keyboard users get one gesture in every mode: Enter or Space on the preview.
  const handleKeyDown = useCallback((event: WebKeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ' || event.key === 'Spacebar') {
      event.preventDefault();
      edit();
    }
  }, [edit]);

  if (editing) return null;

  const lineHeight = Math.round(resolveLineHeight(theme, size));
  const frame: ViewStyle = {
    flexShrink: 1,
    minHeight: lineHeight + 1,
    // Reserves the line the input draws, so nothing moves when editing starts.
    borderBottomWidth: 1,
    borderBottomColor: 'transparent',
  };
  const content = (
    <Text
      // The interactive preview is a <button> on web, which only holds phrasing content.
      variant="span"
      size={size}
      lh={lineHeight}
      fw={fontWeight as never}
      ff={fontFamily}
      c={isEmpty && children == null ? 'muted' : undefined}
      {...textProps}
      style={style}
    >
      {children ?? (isEmpty ? placeholder ?? '' : value)}
    </Text>
  );

  if (!interactive) {
    return (
      <View ref={mergedRef} testID={testID} style={[frame, spacing]} {...a11yProps({ label: accessibilityLabel })}>
        {content}
      </View>
    );
  }

  return (
    <Pressable
      ref={mergedRef}
      testID={testID}
      onPress={handlePress}
      onFocus={isWeb && activationMode === 'focus' ? handleFocus : undefined}
      style={[frame, TEXT_CURSOR, spacing]}
      {...webProps({ onKeyDown: handleKeyDown })}
      {...a11yProps({ role: 'button', label: accessibilityLabel })}
    >
      {content}
    </Pressable>
  );
}, { displayName: 'Editable.Preview' });

// ---------------------------------------------------------------------------
// Input
// ---------------------------------------------------------------------------

/**
 * The text field while editing, typeset like the preview so the layout does
 * not move. Focuses itself when it appears. Renders nothing while not editing.
 */
export const EditableInput = factory<{ props: EditableInputProps; ref: TextInput }>((props, ref) => {
  const { editing } = useEditableContext();
  // Mounted only while editing, so its mount is "editing started".
  return editing ? <ActiveInput {...props} forwardedRef={ref} /> : null;
}, { displayName: 'Editable.Input' });

function ActiveInput(props: EditableInputProps & { forwardedRef: React.Ref<TextInput> }) {
  const { forwardedRef, style, onBlur, onKeyPress, onSubmitEditing, accessibilityLabel, ...rest } = props;
  const { value, setValue, multiline, placeholder } = useEditableContext();
  const internals = useEditableInternals('Editable.Input');
  const {
    size,
    fontWeight,
    fontFamily,
    inputLabel,
    selectAllOnFocus,
    submitOnBlur,
    rootRef,
    inputRef,
    interactingRef,
    editingRef,
    end,
  } = internals;
  const theme = useTheme();
  const mergedRef = useMergedRef<TextInput>(inputRef, forwardedRef);

  // A programmatically focused DOM input puts the caret at the start; typing
  // should continue the text. (Native already places it at the end.)
  const initialLength = useRef(value.length).current;
  useEffect(() => {
    if (!isWeb || selectAllOnFocus) return;
    (inputRef.current as unknown as SelectableNode)?.setSelectionRange?.(initialLength, initialLength);
  }, [initialLength, inputRef, selectAllOnFocus]);

  const handleSubmitEditing = useCallback((event: TextInputSubmitEditingEvent) => {
    onSubmitEditing?.(event);
    if (!multiline) end(true, 'keyboard');
  }, [end, multiline, onSubmitEditing]);

  const handleKeyPress = useCallback((event: TextInputKeyPressEvent) => {
    onKeyPress?.(event);
    // Web (and hardware keyboards, where the platform reports these keys).
    const native = event.nativeEvent as typeof event.nativeEvent & { metaKey?: boolean; ctrlKey?: boolean };
    if (native.key === 'Escape') {
      event.preventDefault?.();
      end(false, 'keyboard');
    } else if (multiline && native.key === 'Enter' && (native.metaKey || native.ctrlKey)) {
      event.preventDefault?.();
      end(true, 'keyboard');
    }
  }, [end, multiline, onKeyPress]);

  const handleBlur = useCallback((event: BlurEvent) => {
    onBlur?.(event);
    if (!editingRef.current || interactingRef.current) return;
    if (isWeb) {
      // Focus moving to a trigger (or anything else inside the editable) is not leaving it.
      const next = (event.nativeEvent as unknown as { relatedTarget?: unknown }).relatedTarget;
      const root = rootRef.current as unknown as { contains?: (node: unknown) => boolean } | null;
      if (next && root?.contains?.(next)) return;
    }
    end(submitOnBlur, 'blur');
  }, [editingRef, end, interactingRef, onBlur, rootRef, submitOnBlur]);

  const fontSize = resolveFontSize(theme, size);
  const lineHeight = Math.round(resolveLineHeight(theme, size));
  const inputStyle: TextStyle = {
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
    minHeight: lineHeight + 1,
    margin: 0,
    padding: 0,
    borderWidth: 0,
    borderBottomWidth: 1,
    borderBottomColor: resolveAccentColor(theme, 'primary') ?? theme.text.link,
    backgroundColor: 'transparent',
    color: theme.text.primary,
    fontSize,
    fontWeight,
    fontFamily: fontFamily ?? theme.fontFamily,
    // A single-line native field centers its text; a line height would shift it.
    ...(isWeb || multiline ? { lineHeight } : null),
    ...(multiline ? { textAlignVertical: 'top' as const } : null),
  };
  const submitBehavior: SubmitBehavior = multiline ? 'newline' : 'submit';

  return (
    <TextInput
      autoFocus
      placeholder={placeholder}
      placeholderTextColor={theme.text.muted}
      selectTextOnFocus={selectAllOnFocus}
      submitBehavior={submitBehavior}
      {...rest}
      ref={mergedRef}
      value={value}
      onChangeText={setValue}
      multiline={multiline}
      onBlur={handleBlur}
      onKeyPress={handleKeyPress}
      onSubmitEditing={handleSubmitEditing}
      style={[inputStyle, NO_OUTLINE, style]}
      {...webProps({ dataSet: PLOCKS_INPUT_DATASET })}
      {...a11yProps({ label: accessibilityLabel ?? inputLabel ?? placeholder })}
    />
  );
}

// ---------------------------------------------------------------------------
// Triggers
// ---------------------------------------------------------------------------

type TriggerKind = 'edit' | 'submit' | 'cancel';

const TRIGGER_DEFAULTS: Record<TriggerKind, { icon: string; label: string }> = {
  edit: { icon: 'edit', label: 'Edit' },
  submit: { icon: 'check', label: 'Save' },
  cancel: { icon: 'x', label: 'Cancel' },
};

function chain<Args extends unknown[]>(
  first: ((...args: Args) => void) | undefined,
  second: (...args: Args) => void
): (...args: Args) => void {
  return (...args) => {
    first?.(...args);
    second(...args);
  };
}

function createTrigger(kind: TriggerKind, displayName: string) {
  return factory<{ props: EditableTriggerProps; ref: View }>((props, ref) => {
    const { children, disabled: disabledProp, onPressIn, onPressOut, ...buttonProps } = props;
    const context = useEditableContext();
    const { interactingRef, editTriggerRef } = useEditableInternals(displayName);
    const mergedRef = useMergedRef<View>(kind === 'edit' ? editTriggerRef : undefined, ref);

    const { edit, submit, cancel } = context;
    const action = kind === 'edit' ? edit : kind === 'submit' ? submit : cancel;
    // Pressing a trigger blurs the input; flag it so that blur is not treated
    // as leaving the editable (which would submit before "cancel" is pressed).
    const handlePressIn = useCallback(() => {
      interactingRef.current = true;
    }, [interactingRef]);
    const handlePressOut = useCallback(() => {
      interactingRef.current = false;
    }, [interactingRef]);
    const handlePress = useCallback(() => {
      interactingRef.current = false;
      action();
    }, [action, interactingRef]);

    // Each trigger exists only in the mode it applies to.
    if ((kind === 'edit') === context.editing) return null;

    const disabled = disabledProp ?? (context.disabled || (kind === 'edit' && context.readOnly));

    if (React.isValidElement<EditableTriggerChildProps & { ref?: React.Ref<View> }>(children)) {
      const child = children.props;
      return React.cloneElement(children, {
        onPress: chain(child.onPress as (() => void) | undefined, handlePress),
        onPressIn: chain(child.onPressIn as (() => void) | undefined, handlePressIn),
        onPressOut: chain(child.onPressOut as (() => void) | undefined, handlePressOut),
        disabled: child.disabled ?? disabled,
        ref: child.ref ? mergeRefs(child.ref, mergedRef) : mergedRef,
      });
    }

    const defaults = TRIGGER_DEFAULTS[kind];
    return (
      <IconButton
        icon={defaults.icon}
        variant="none"
        size="sm"
        accessibilityLabel={defaults.label}
        {...buttonProps}
        ref={mergedRef}
        disabled={disabled}
        onPress={handlePress}
        onPressIn={chain(onPressIn, handlePressIn)}
        onPressOut={chain(onPressOut, handlePressOut)}
      />
    );
  }, { displayName });
}

/** Starts editing. Shown only while not editing. */
export const EditableEditTrigger = createTrigger('edit', 'Editable.EditTrigger');
/** Commits the draft. Shown only while editing. */
export const EditableSubmitTrigger = createTrigger('submit', 'Editable.SubmitTrigger');
/** Reverts the draft. Shown only while editing. */
export const EditableCancelTrigger = createTrigger('cancel', 'Editable.CancelTrigger');

/**
 * A row for the triggers. Children can be a function of the editable's state
 * for full control over what is shown when.
 */
export const EditableControl = factory<{ props: EditableControlProps; ref: View }>((props, ref) => {
  const { styleProps, otherProps } = extractStyleProps(props);
  const { children, style, testID } = otherProps;
  const spacing = useStyleProps(styleProps);
  const context = useEditableContext();
  return (
    <View ref={ref} testID={testID} style={[{ flexDirection: 'row', alignItems: 'center', gap: 2 }, spacing, style]}>
      {typeof children === 'function'
        ? children(context)
        : children ?? (
          <>
            <EditableEditTrigger />
            <EditableSubmitTrigger />
            <EditableCancelTrigger />
          </>
        )}
    </View>
  );
}, { displayName: 'Editable.Control' });

// ---------------------------------------------------------------------------
// Root
// ---------------------------------------------------------------------------

const Root = factory<{ props: EditableProps; ref: View }>((props, ref) => {
  const { styleProps, otherProps } = extractStyleProps(props);
  const {
    value: valueProp,
    defaultValue,
    onChange,
    onSubmit,
    onCancel,
    editing: editingProp,
    defaultEditing,
    onEditingChange,
    activationMode = 'press',
    submitOnBlur = true,
    selectAllOnFocus = false,
    placeholder,
    disabled = false,
    readOnly = false,
    multiline = false,
    size = 'md',
    fw,
    ff,
    accessibilityLabel,
    children,
    style,
    testID,
  } = otherProps;
  const spacing = useStyleProps(styleProps);

  const [value, setValueState] = useControllableState<string>({
    value: valueProp,
    defaultValue,
    finalValue: '',
    onChange,
  });
  const [editingState, setEditing] = useControllableState<boolean>({
    value: editingProp,
    defaultValue: defaultEditing,
    finalValue: false,
    onChange: onEditingChange,
  });
  // Disabled and read-only win over a controlled `editing`.
  const editing = editingState && !disabled && !readOnly;

  const rootRef = useRef<View | null>(null);
  const inputRef = useRef<TextInput | null>(null);
  const previewRef = useRef<View | null>(null);
  const editTriggerRef = useRef<View | null>(null);
  const interactingRef = useRef(false);
  const restoringFocusRef = useRef(false);
  const restoreFocusRef = useRef(false);
  const valueRef = useRef(value);
  const editingRef = useRef(editing);
  /** The text to go back to on cancel: what it was when editing started. */
  const committedRef = useRef(value);
  const handlersRef = useRef({ onSubmit, onCancel });
  const mergedRootRef = useMergedRef<View>(rootRef, ref);

  // Event handlers read these synchronously; keep them in step with each render.
  useEffect(() => {
    valueRef.current = value;
    editingRef.current = editing;
    handlersRef.current = { onSubmit, onCancel };
  });

  // However editing starts (a part, the `editing` prop), remember the text to revert to.
  useEffect(() => {
    if (editing) committedRef.current = valueRef.current;
  }, [editing]);

  // Leaving edit mode by keyboard or trigger unmounts the focused element;
  // hand focus back to where editing can be started again. Web only — native
  // has no keyboard focus to restore, and the keyboard closes with the input.
  useEffect(() => {
    if (editing || !restoreFocusRef.current) return;
    restoreFocusRef.current = false;
    if (!isWeb) return;
    const target = (editTriggerRef.current ?? previewRef.current) as unknown as Focusable;
    restoringFocusRef.current = true;
    try {
      target?.focus?.();
    } finally {
      restoringFocusRef.current = false;
    }
  }, [editing]);

  const setValue = useCallback((next: string) => {
    valueRef.current = next;
    setValueState(next);
  }, [setValueState]);

  const edit = useCallback(() => {
    if (disabled || readOnly || editingRef.current) return;
    editingRef.current = true;
    committedRef.current = valueRef.current;
    setEditing(true);
  }, [disabled, readOnly, setEditing]);

  const end = useCallback((commit: boolean, reason: EditableEndReason) => {
    // Enter is followed by a blur, a trigger press by both: only the first counts.
    if (!editingRef.current) return;
    editingRef.current = false;
    restoreFocusRef.current = reason === 'keyboard' || reason === 'trigger';
    if (commit) {
      committedRef.current = valueRef.current;
      handlersRef.current.onSubmit?.(valueRef.current);
    } else {
      if (valueRef.current !== committedRef.current) setValue(committedRef.current);
      handlersRef.current.onCancel?.();
    }
    setEditing(false);
  }, [setEditing, setValue]);

  const submit = useCallback(() => end(true, 'trigger'), [end]);
  const cancel = useCallback(() => end(false, 'trigger'), [end]);

  const context = useMemo<EditableContextValue>(() => ({
    value,
    editing,
    isEmpty: value === '',
    disabled,
    readOnly,
    multiline,
    placeholder,
    setValue,
    edit,
    submit,
    cancel,
  }), [value, editing, disabled, readOnly, multiline, placeholder, setValue, edit, submit, cancel]);

  const fontWeight = typeof fw === 'number' ? (String(fw) as TextStyle['fontWeight']) : fw === undefined ? undefined : FONT_WEIGHTS[fw] ?? fw;
  const internals = useMemo<EditableInternalContextValue>(() => ({
    activationMode,
    submitOnBlur,
    selectAllOnFocus,
    size,
    fontWeight,
    fontFamily: ff,
    inputLabel: accessibilityLabel,
    rootRef,
    inputRef,
    previewRef,
    editTriggerRef,
    interactingRef,
    restoringFocusRef,
    editingRef,
    end,
  }), [activationMode, submitOnBlur, selectAllOnFocus, size, fontWeight, ff, accessibilityLabel, end]);

  return (
    <EditableContext.Provider value={context}>
      <EditableInternalContext.Provider value={internals}>
        <View
          ref={mergedRootRef}
          testID={testID}
          style={[
            { flexDirection: 'row', alignItems: multiline ? 'flex-start' : 'center', gap: 4 },
            disabled ? { opacity: 0.5 } : null,
            spacing,
            style,
          ]}
          {...a11yProps({ disabled })}
        >
          {children ?? (
            <>
              <EditablePreview />
              <EditableInput />
            </>
          )}
        </View>
      </EditableInternalContext.Provider>
    </EditableContext.Provider>
  );
}, { displayName: 'Editable' });

/**
 * Text that turns into a field in place. `<Editable defaultValue="Title"
 * onSubmit={save} />` is the whole thing; compose `Editable.Preview`,
 * `Editable.Input`, `Editable.Control` and the triggers for buttons or a
 * custom layout.
 */
export const Editable = withStatics(Root, {
  Preview: EditablePreview,
  Input: EditableInput,
  Control: EditableControl,
  EditTrigger: EditableEditTrigger,
  SubmitTrigger: EditableSubmitTrigger,
  CancelTrigger: EditableCancelTrigger,
});
