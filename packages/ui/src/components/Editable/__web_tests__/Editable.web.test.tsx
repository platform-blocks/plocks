import React from 'react';
import { act, fireEvent, render as rtlRender, screen } from '@testing-library/react';

import { PlocksProvider } from '../../../core/theme/PlocksProvider';
import { Editable } from '../Editable';

const render = (ui: React.ReactElement) => rtlRender(<PlocksProvider>{ui}</PlocksProvider>);

const input = () => screen.getByRole('textbox') as HTMLInputElement | HTMLTextAreaElement;
const type = (value: string) => fireEvent.change(input(), { target: { value } });

describe('Editable (react-native-web DOM)', () => {
  it('starts editing on click and focuses the input with the caret at the end', () => {
    render(<Editable defaultValue="Title" accessibilityLabel="Document title" />);
    const preview = screen.getByRole('button', { name: 'Title' });
    expect(preview.tabIndex).toBe(0);
    // Phrasing content only: the preview is a <button>.
    expect(preview.querySelector('p, div')).toBeNull();

    fireEvent.click(preview);
    const field = screen.getByRole('textbox', { name: 'Document title' }) as HTMLInputElement;
    expect(field.value).toBe('Title');
    expect(document.activeElement).toBe(field);
    expect(field.selectionStart).toBe(5);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it.each(['Enter', ' '])('starts editing from the keyboard with %j on the preview', (key) => {
    render(<Editable defaultValue="Title" />);
    fireEvent.keyDown(screen.getByRole('button', { name: 'Title' }), { key });
    expect(document.activeElement).toBe(input());
  });

  it('Enter submits and returns focus to the preview', () => {
    const onSubmit = jest.fn();
    const onCancel = jest.fn();
    render(<Editable defaultValue="Title" onSubmit={onSubmit} onCancel={onCancel} />);
    fireEvent.click(screen.getByRole('button', { name: 'Title' }));
    type('Renamed');
    fireEvent.keyDown(input(), { key: 'Enter' });

    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith('Renamed');
    expect(onCancel).not.toHaveBeenCalled();
    expect(screen.queryByRole('textbox')).toBeNull();
    const preview = screen.getByRole('button', { name: 'Renamed' });
    expect(document.activeElement).toBe(preview);
  });

  it('Escape cancels, restores the text and returns focus to the preview', () => {
    const onSubmit = jest.fn();
    const onCancel = jest.fn();
    const onChange = jest.fn();
    render(<Editable defaultValue="Title" onSubmit={onSubmit} onCancel={onCancel} onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: 'Title' }));
    type('Draft');
    fireEvent.keyDown(input(), { key: 'Escape' });

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(onChange).toHaveBeenLastCalledWith('Title');
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Title' }));
  });

  it('does not submit while an IME composition is confirming with Enter', () => {
    const onSubmit = jest.fn();
    render(<Editable defaultValue="Title" defaultEditing onSubmit={onSubmit} />);
    fireEvent.keyDown(input(), { key: 'Enter', isComposing: true, keyCode: 229 });
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole('textbox')).toBeTruthy();
  });

  it('multiline: Enter keeps editing, Cmd/Ctrl+Enter submits', () => {
    const onSubmit = jest.fn();
    render(<Editable defaultValue="Line one" multiline defaultEditing onSubmit={onSubmit} />);
    expect(input().tagName).toBe('TEXTAREA');

    fireEvent.keyDown(input(), { key: 'Enter' });
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole('textbox')).toBeTruthy();

    type('Line one\nLine two');
    fireEvent.keyDown(input(), { key: 'Enter', ctrlKey: true });
    expect(onSubmit).toHaveBeenCalledWith('Line one\nLine two');
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('multiline: Cmd+Enter submits too, and Escape cancels', () => {
    const onSubmit = jest.fn();
    const onCancel = jest.fn();
    const { unmount } = render(<Editable defaultValue="A" multiline defaultEditing onSubmit={onSubmit} />);
    fireEvent.keyDown(input(), { key: 'Enter', metaKey: true });
    expect(onSubmit).toHaveBeenCalledWith('A');
    unmount();

    render(<Editable defaultValue="A" multiline defaultEditing onCancel={onCancel} />);
    fireEvent.keyDown(input(), { key: 'Escape' });
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it('blur submits by default and does not steal focus back', () => {
    const onSubmit = jest.fn();
    render(
      <>
        <Editable defaultValue="Title" onSubmit={onSubmit} />
        <button type="button">Elsewhere</button>
      </>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Title' }));
    type('Edited');
    const elsewhere = screen.getByRole('button', { name: 'Elsewhere' });
    act(() => elsewhere.focus());

    expect(onSubmit).toHaveBeenCalledWith('Edited');
    expect(document.activeElement).toBe(elsewhere);
  });

  it('blur cancels when submitOnBlur is off', () => {
    const onSubmit = jest.fn();
    const onCancel = jest.fn();
    render(<Editable defaultValue="Title" submitOnBlur={false} onSubmit={onSubmit} onCancel={onCancel} />);
    fireEvent.click(screen.getByRole('button', { name: 'Title' }));
    type('Edited');
    fireEvent.blur(input());
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Title' })).toBeTruthy();
  });

  it('moving focus to a trigger is not a blur: cancel still cancels', () => {
    const onSubmit = jest.fn();
    const onCancel = jest.fn();
    render(
      <Editable defaultValue="Title" onSubmit={onSubmit} onCancel={onCancel}>
        <Editable.Preview />
        <Editable.Input />
        <Editable.Control />
      </Editable>
    );
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    type('Draft');
    const cancel = screen.getByRole('button', { name: 'Cancel' });
    // What a browser does on mousedown: focus moves to the button, the input blurs.
    act(() => cancel.focus());
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole('textbox')).toBeTruthy();

    fireEvent.click(cancel);
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Title' })).toBeTruthy();
  });

  it('returns focus to the edit trigger when there is one', () => {
    render(
      <Editable defaultValue="Title" activationMode="none">
        <Editable.Preview />
        <Editable.Input />
        <Editable.Control />
      </Editable>
    );
    // No activation: the preview is plain text.
    expect(screen.queryByRole('button', { name: 'Title' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    expect(document.activeElement).toBe(input());
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Edit' }));
  });

  it('activationMode focus: focusing the preview edits, and Escape does not reopen it', () => {
    render(<Editable defaultValue="Title" activationMode="focus" />);
    act(() => screen.getByRole('button', { name: 'Title' }).focus());
    expect(document.activeElement).toBe(input());

    fireEvent.keyDown(input(), { key: 'Escape' });
    const preview = screen.getByRole('button', { name: 'Title' });
    expect(document.activeElement).toBe(preview);
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('activationMode doublePress: one click does nothing, two edit', () => {
    render(<Editable defaultValue="Title" activationMode="doublePress" />);
    const preview = screen.getByRole('button', { name: 'Title' });
    fireEvent.click(preview);
    expect(screen.queryByRole('textbox')).toBeNull();
    fireEvent.click(preview);
    expect(document.activeElement).toBe(input());
  });

  it('is inert while disabled', () => {
    render(<Editable testID="root" defaultValue="Title" disabled />);
    expect(screen.getByTestId('root').getAttribute('aria-disabled')).toBe('true');
    expect(screen.queryByRole('button')).toBeNull();
    fireEvent.click(screen.getByText('Title'));
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('opts the input out of the global focus outline', () => {
    render(<Editable defaultValue="Title" defaultEditing />);
    expect(input().getAttribute('data-plocks-input')).toBe('true');
  });
});
