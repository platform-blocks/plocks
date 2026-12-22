import React, { useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';
import { a11yProps } from '../../core/accessibility/a11yProps';
import { useA11yId } from '../../core/accessibility/useA11yId';
import { isWeb, webProps, type WebKeyboardEvent } from '../../core/platform';
import { useTheme } from '../../core/theme/ThemeProvider';
import { useControllableState } from '../../hooks/useControllableState';
import { Text } from '../Text';
import { TextArea } from '../TextArea';
import { editMentions } from './edit';
import type { MentionOption, MentionsProps, MentionsValue } from './types';

export type { MentionOption, MentionRange, MentionsProps, MentionsValue } from './types';

export function Mentions({
  value,
  defaultValue,
  onChange,
  suggestions,
  limit = 8,
  suggestionsPosition = 'below',
  textInputProps,
  onFocus,
  onBlur,
  style,
  flex,
  ...props
}: MentionsProps) {
  const [draft, change] = useControllableState<MentionsValue>({
    value,
    defaultValue,
    finalValue: { text: '', mentions: [] },
    onChange,
  });
  const [selection, setSelection] = useState({ start: 0, end: 0 });
  const [focused, setFocused] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [highlight, setHighlight] = useState(0);
  const [requestedSelection, requestSelection] = useState<typeof selection>();
  const input = useRef<TextInput>(null);
  const theme = useTheme();
  const listId = useA11yId(undefined, 'plocks-mentions');
  const prefix = draft.text.slice(0, selection.start);
  const token = prefix.match(/(?:^|\s)(\S*)$/)?.[1] ?? '';
  const trigger = Object.keys(suggestions)
    .filter(Boolean)
    .sort((a, b) => b.length - a.length)
    .find((key) => token.startsWith(key));
  const start = selection.start - token.length;
  const insideMention = draft.mentions.some((item) => item.start <= start && start < item.end);
  const options =
    focused &&
    !dismissed &&
    !props.disabled &&
    !props.readOnly &&
    props.editable !== false &&
    !insideMention &&
    selection.start === selection.end &&
    trigger
      ? suggestions[trigger]
          .filter((item) => item.display.toLowerCase().includes(token.slice(trigger.length).toLowerCase()))
          .slice(0, limit)
      : [];
  const active = Math.min(highlight, options.length - 1);

  function choose(option: MentionOption) {
    if (!trigger) return;
    const display = trigger + option.display;
    const suffix = draft.text.slice(selection.end);
    const inserted = display + (/^[\s.,!?;:)]/.test(suffix) ? '' : ' ');
    const text = draft.text.slice(0, start) + inserted + suffix;
    if (props.maxLength !== undefined && text.length > props.maxLength) return;
    const next = editMentions(draft, text, { start, end: selection.end }).value;
    next.mentions.push({ ...option, trigger, start, end: start + display.length });
    next.mentions.sort((a, b) => a.start - b.start);
    change(next);
    const caret = { start: start + inserted.length, end: start + inserted.length };
    requestSelection(caret);
    setSelection(caret);
    setDismissed(true);
    if (isWeb) {
      input.current?.focus();
    } else {
      // Removing the pressed suggestion can release native focus during layout.
      // Restore the insertion point after the updated text reaches the input.
      requestAnimationFrame(() => {
        input.current?.focus();
        input.current?.setSelection(caret.start, caret.end);
      });
    }
  }

  const list = options.length > 0 && (
    <View
      nativeID={listId}
      {...a11yProps({ role: 'listbox' })}
      style={{ backgroundColor: theme.backgrounds.surface }}
    >
      {options.map((option, index) => (
        <Pressable
          key={option.id}
          nativeID={listId + '-' + index}
          role="option"
          aria-selected={index === active}
          {...webProps({ onMouseDown: (event) => event.preventDefault(), tabIndex: -1 })}
          style={{ padding: 8, backgroundColor: index === active ? theme.backgrounds.pressed : undefined }}
          onPress={() => choose(option)}
        >
          <Text>{option.display}</Text>
        </Pressable>
      ))}
    </View>
  );
  return (
    <View style={[flex === undefined ? undefined : { flex }, style]}>
      {suggestionsPosition === 'above' && list}
      <TextArea
        {...props}
        ref={input}
        value={draft.text}
        onFocus={() => {
          setFocused(true);
          onFocus?.();
        }}
        onBlur={() => {
          setFocused(false);
          onBlur?.();
        }}
        onChangeText={(text) => {
          const next = editMentions(draft, text, selection);
          change(next.value);
          setSelection({ start: next.caret, end: next.caret });
          requestSelection(undefined);
          setHighlight(0);
          setDismissed(false);
        }}
        textInputProps={{
          ...textInputProps,
          ...(options.length
            ? {
                'aria-controls': listId,
                'aria-activedescendant': listId + '-' + active,
                'aria-autocomplete': 'list',
              }
            : {}),
          selection: requestedSelection ?? textInputProps?.selection,
          onSelectionChange: (event) => {
            setSelection(event.nativeEvent.selection);
            requestSelection(undefined);
            textInputProps?.onSelectionChange?.(event);
          },
          onKeyPress: (nativeEvent) => {
            textInputProps?.onKeyPress?.(nativeEvent);
            if (!isWeb || nativeEvent.isDefaultPrevented?.()) return;
            const event = nativeEvent as unknown as WebKeyboardEvent;
            if (options.length && !(event.nativeEvent as { isComposing?: boolean })?.isComposing) {
              switch (event.key) {
                case 'ArrowDown':
                  setHighlight((active + 1) % options.length);
                  break;
                case 'ArrowUp':
                  setHighlight((active + options.length - 1) % options.length);
                  break;
                case 'Escape':
                  setDismissed(true);
                  break;
                case 'Enter':
                  choose(options[active]);
                  break;
                default:
                  textInputProps?.onKeyDown?.(event);
                  return;
              }
              event.preventDefault();
              event.stopPropagation();
            } else textInputProps?.onKeyDown?.(event);
          },
        }}
      />
      {suggestionsPosition === 'below' && list}
    </View>
  );
}
