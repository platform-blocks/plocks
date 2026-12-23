import React, { createRef } from 'react';
import { AccessibilityInfo, StyleSheet, Text, TextInput, View } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { DEFAULT_THEME } from '../../../core/theme/defaultTheme';
import { TextArea } from '../TextArea';

const getInput = () => screen.UNSAFE_getByType(TextInput);
const RING = DEFAULT_THEME.states!.focusRing!;

/** Whether the focus ring (the only node bordered in the ring color) is drawn. */
const ringDrawn = () =>
  screen.UNSAFE_queryAllByType(View).some((node) => StyleSheet.flatten(node.props.style)?.borderColor === RING);

describe('TextArea (native)', () => {
  beforeEach(() => {
    jest.spyOn(AccessibilityInfo, 'announceForAccessibilityWithOptions').mockImplementation(() => {});
  });
  afterEach(() => jest.restoreAllMocks());

  it('forwards its ref to the TextInput', () => {
    const ref = createRef<TextInput>();
    render(<TextArea label="Notes" ref={ref} />);
    expect(ref.current).toBe(getInput().instance);
  });

  it('is multiline, labelled, and typeable uncontrolled', () => {
    render(<TextArea label="Notes" defaultValue="Hello" />);
    const input = getInput();
    expect(input.props.multiline).toBe(true);
    expect(input.props['aria-label']).toBe('Notes');
    fireEvent.changeText(input, 'Hello there');
    expect(getInput().props.value).toBe('Hello there');
  });

  it('shows the error as an alert instead of the helper text', () => {
    render(<TextArea label="Notes" helperText="Optional" error="Too short" />);
    expect(screen.getByRole('alert')).toBeTruthy();
    expect(screen.getByText('Too short')).toBeTruthy();
    expect(screen.queryByText('Optional')).toBeNull();
  });

  it('grows with its content when autoResize is on', () => {
    render(<TextArea label="Notes" autoResize minRows={1} maxRows={3} defaultValue="one" />);
    expect(getInput().props.numberOfLines).toBe(1);
    fireEvent.changeText(getInput(), 'one\ntwo');
    expect(getInput().props.numberOfLines).toBe(2);
    fireEvent.changeText(getInput(), 'a\nb\nc\nd\ne');
    expect(getInput().props.numberOfLines).toBe(3);
  });

  it('counts characters and refuses text past maxLength', () => {
    render(<TextArea label="Bio" maxLength={5} showCharCounter defaultValue="abc" />);
    expect(screen.getByText('3/5')).toBeTruthy();
    fireEvent.changeText(getInput(), 'abcdefgh');
    expect(getInput().props.value).toBe('abc');
  });

  it('clears through a labelled clear button', () => {
    const onClear = jest.fn();
    render(<TextArea label="Notes" defaultValue="draft" clearable onClear={onClear} />);
    fireEvent.press(screen.getByLabelText('Clear'));
    expect(getInput().props.value).toBe('');
    expect(onClear).toHaveBeenCalled();
  });

  it('maps readOnly to a non-editable TextInput', () => {
    render(<TextArea label="Notes" readOnly value="fixed" />);
    expect(getInput().props.editable).toBe(false);
  });

  it('draws the focus ring while focused, except unstyled', () => {
    const { rerender } = render(<TextArea label="Notes" />);
    fireEvent(getInput(), 'focus');
    expect(ringDrawn()).toBe(true);
    rerender(<TextArea label="Notes" variant="unstyled" />);
    expect(ringDrawn()).toBe(false);
  });

  it('forces the focused look with `focused`', () => {
    const { rerender } = render(<TextArea label="Notes" focused />);
    expect(ringDrawn()).toBe(true);
    rerender(<TextArea label="Notes" focused={false} />);
    fireEvent(getInput(), 'focus');
    expect(ringDrawn()).toBe(false);
  });

  it('runs textInputProps.onFocus / onBlur alongside the ring and onFocus / onBlur', () => {
    const onFocus = jest.fn();
    const nativeFocus = jest.fn();
    const nativeBlur = jest.fn();
    render(<TextArea label="Notes" onFocus={onFocus} textInputProps={{ onFocus: nativeFocus, onBlur: nativeBlur }} />);
    fireEvent(getInput(), 'focus', { nativeEvent: {} });
    expect(nativeFocus).toHaveBeenCalledWith({ nativeEvent: {} });
    expect(onFocus).toHaveBeenCalledTimes(1);
    expect(ringDrawn()).toBe(true);
    fireEvent(getInput(), 'blur', { nativeEvent: {} });
    expect(nativeBlur).toHaveBeenCalledTimes(1);
    expect(ringDrawn()).toBe(false);
  });

  it('fills its parent with `flex`: no rows height, the box grows', () => {
    render(<TextArea label="Body" testID="body" flex={1} rows={4} />);
    expect(StyleSheet.flatten(screen.getByTestId('body').props.style).flex).toBe(1);
    const input = StyleSheet.flatten(getInput().props.style);
    expect(input.height).toBeUndefined();
    expect(input.flexGrow).toBe(1);
  });

  it('sizes the root with `w` (over `fullWidth`) and the text box with its own `h`', () => {
    render(<TextArea label="Notes" testID="notes" fullWidth w={240} h={120} />);
    const root = StyleSheet.flatten(screen.getByTestId('notes').props.style);
    expect(root.width).toBe(240);
    expect(root.height).toBeUndefined();
    expect(StyleSheet.flatten(getInput().props.style).height).toBe(120);
  });

  describe('bottomSection', () => {
    const renderWithSection = (props: Partial<React.ComponentProps<typeof TextArea>> = {}) => {
      const ref = createRef<TextInput>();
      render(<TextArea label="Notes" ref={ref} testID="notes" bottomSection={<Text>12 / 200</Text>} {...props} />);
      // The host mock shares one `focus` across instances, so earlier calls are dropped.
      const focus = jest.spyOn(ref.current as TextInput, 'focus').mockImplementation(() => {});
      focus.mockClear();
      return { focus, section: screen.getByTestId('notes-bottom-section') };
    };

    it('renders nothing extra without it', () => {
      render(<TextArea label="Notes" testID="notes" />);
      expect(screen.queryByTestId('notes-bottom-section')).toBeNull();
    });

    it('renders inside the field frame, under the text input', () => {
      renderWithSection();
      expect(screen.getByText('12 / 200')).toBeTruthy();

      // The frame's control column holds the TextInput, then the section.
      type Json = { props: Record<string, unknown>; children: Array<Json | string> | null };
      const columns: string[][] = [];
      const walk = (node: Json | string) => {
        if (typeof node === 'string') return;
        const kids = (node.children ?? []).filter((kid): kid is Json => typeof kid !== 'string');
        if (kids.some((kid) => kid.props.testID === 'notes-bottom-section')) {
          columns.push(kids.map((kid) => (kid.props.multiline ? 'input' : String(kid.props.testID))));
        }
        kids.forEach(walk);
      };
      walk(screen.toJSON() as unknown as Json);
      expect(columns).toEqual([['input', 'notes-bottom-section']]);
    });

    it('focuses the text area when its empty space is pressed', () => {
      const { focus, section } = renderWithSection();
      expect(section.props.onStartShouldSetResponder()).toBe(true);
      fireEvent(section, 'responderRelease');
      expect(focus).toHaveBeenCalledTimes(1);
    });

    it('lets its content take presses by default and makes it display-only with pointerEvents "none"', () => {
      const interactive = renderWithSection();
      const contentOf = (section: typeof interactive.section) => StyleSheet.flatten((section.children[0] as typeof section).props.style);
      expect(contentOf(interactive.section).pointerEvents).toBe('auto');
      screen.unmount();

      const displayOnly = renderWithSection({ bottomSectionPointerEvents: 'none' });
      expect(contentOf(displayOnly.section).pointerEvents).toBe('none');
      fireEvent(displayOnly.section, 'responderRelease');
      expect(displayOnly.focus).toHaveBeenCalledTimes(1);
    });

    it('does not focus a disabled text area', () => {
      const { focus, section } = renderWithSection({ disabled: true });
      expect(section.props.onStartShouldSetResponder()).toBe(false);
      fireEvent(section, 'responderRelease');
      expect(focus).not.toHaveBeenCalled();
    });
  });
});
