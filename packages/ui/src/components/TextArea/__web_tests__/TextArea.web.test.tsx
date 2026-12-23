import React from 'react';
import { fireEvent, render as rtlRender, screen } from '@testing-library/react';

import { Pressable, Text } from 'react-native';

import { PlocksProvider } from '../../../core/theme/PlocksProvider';
import { TextArea } from '../TextArea';

const render = (ui: React.ReactElement) => rtlRender(<PlocksProvider>{ui}</PlocksProvider>);

describe('TextArea (react-native-web DOM)', () => {
  it('renders a labelled textarea described by its error', () => {
    render(<TextArea id="notes" label="Notes" required error="Please add a note" />);

    const textarea = screen.getByRole('textbox', { name: 'Notes' });
    expect(textarea.tagName).toBe('TEXTAREA');
    expect(textarea.getAttribute('aria-invalid')).toBe('true');
    expect(textarea.getAttribute('aria-required')).toBe('true');
    expect(textarea.getAttribute('aria-describedby')).toBe('notes-error');
    expect(screen.getByRole('alert').textContent).toBe('Please add a note');
    expect(textarea.getAttribute('data-plocks-input')).toBe('true');
  });

  it('describes the textarea by its description and helper text', () => {
    render(<TextArea id="bio" label="Bio" description="Shown on your profile" helperText="Max 200 characters" />);
    const textarea = screen.getByRole('textbox', { name: 'Bio' });
    expect(textarea.getAttribute('aria-describedby')).toBe('bio-description bio-helper');
  });

  it('sizes the textarea by `h`, not its rows (the flex basis does not override the height)', () => {
    render(<TextArea label="Body" h={240} rows={2} />);
    const style = window.getComputedStyle(screen.getByRole('textbox', { name: 'Body' }));
    expect(style.height).toBe('240px');
    expect(style.flexBasis).toBe('auto');
  });

  it('grows the textarea to fill the field with `flex`', () => {
    render(<TextArea label="Body" flex={1} />);
    const style = window.getComputedStyle(screen.getByRole('textbox', { name: 'Body' }));
    expect(style.height).toBe('');
    expect(style.flexGrow).toBe('1');
    expect(style.flexBasis).toBe('auto');
  });

  it('draws no focus ring when unstyled', () => {
    const { container } = render(<TextArea label="Notes" variant="unstyled" />);
    const countViews = () => container.querySelectorAll('div').length;
    const before = countViews();
    fireEvent.focus(screen.getByRole('textbox', { name: 'Notes' }));
    expect(countViews()).toBe(before);
  });

  it('renders bottomSection inside the frame and focuses the textarea when its empty space is pressed', () => {
    const onPress = jest.fn();
    render(
      <TextArea
        label="Message"
        testID="msg"
        bottomSection={<Pressable role="button" aria-label="Attach" onPress={onPress} />}
      />
    );
    const textarea = screen.getByRole('textbox', { name: 'Message' });
    const section = screen.getByTestId('msg-bottom-section');
    expect(textarea.parentElement?.contains(section)).toBe(true);
    expect(textarea.compareDocumentPosition(section) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    // The section's own chrome does not join the field's accessible name.
    expect(screen.getByRole('button', { name: 'Attach' })).toBeTruthy();

    expect(document.activeElement).not.toBe(textarea);
    fireEvent.mouseDown(section);
    fireEvent.mouseUp(section);
    expect(document.activeElement).toBe(textarea);
  });

  it('makes bottomSection display-only with bottomSectionPointerEvents="none"', () => {
    render(<TextArea label="Message" testID="msg" bottomSection={<Text>0 / 200</Text>} bottomSectionPointerEvents="none" />);
    const content = screen.getByTestId('msg-bottom-section').firstElementChild as HTMLElement;
    expect(content.textContent).toBe('0 / 200');
    expect(window.getComputedStyle(content).pointerEvents).toBe('none');
  });
});
