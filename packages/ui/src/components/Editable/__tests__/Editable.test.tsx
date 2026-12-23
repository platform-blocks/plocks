import React from 'react';
import { Pressable, Text as RNText } from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';

import { Editable } from '../Editable';
import { useEditableContext } from '../context';

const flat = (style: unknown) => Object.assign({}, ...[style].flat(Infinity).filter(Boolean));

describe('Editable', () => {
  it('shows the text, then an input holding it once pressed', () => {
    const onEditingChange = jest.fn();
    const api = render(<Editable defaultValue="Title" onEditingChange={onEditingChange} />);
    expect(api.queryByDisplayValue('Title')).toBeNull();

    fireEvent.press(api.getByText('Title'));
    expect(api.getByDisplayValue('Title')).toBeTruthy();
    expect(api.queryByText('Title')).toBeNull();
    expect(onEditingChange).toHaveBeenCalledWith(true);
  });

  it('reports draft changes and submits on the return key', () => {
    const onChange = jest.fn();
    const onSubmit = jest.fn();
    const api = render(<Editable defaultValue="Title" onChange={onChange} onSubmit={onSubmit} />);
    fireEvent.press(api.getByText('Title'));
    fireEvent.changeText(api.getByDisplayValue('Title'), 'New title');
    expect(onChange).toHaveBeenLastCalledWith('New title');
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent(api.getByDisplayValue('New title'), 'submitEditing', { nativeEvent: { text: 'New title' } });
    expect(onSubmit).toHaveBeenCalledTimes(1);
    expect(onSubmit).toHaveBeenCalledWith('New title');
    expect(api.getByText('New title')).toBeTruthy();
    expect(api.queryByDisplayValue('New title')).toBeNull();
  });

  it('submits once when the return key is followed by a blur', () => {
    const onSubmit = jest.fn();
    const api = render(<Editable defaultValue="Title" defaultEditing onSubmit={onSubmit} />);
    const input = api.getByDisplayValue('Title');
    act(() => {
      input.props.onSubmitEditing({ nativeEvent: { text: 'Title' } });
      input.props.onBlur({ nativeEvent: {} });
    });
    expect(onSubmit).toHaveBeenCalledTimes(1);
  });

  it('submits on blur by default', () => {
    const onSubmit = jest.fn();
    const onCancel = jest.fn();
    const api = render(<Editable defaultValue="Title" defaultEditing onSubmit={onSubmit} onCancel={onCancel} />);
    fireEvent.changeText(api.getByDisplayValue('Title'), 'Edited');
    fireEvent(api.getByDisplayValue('Edited'), 'blur', { nativeEvent: {} });
    expect(onSubmit).toHaveBeenCalledWith('Edited');
    expect(onCancel).not.toHaveBeenCalled();
    expect(api.getByText('Edited')).toBeTruthy();
  });

  it('cancels on blur when submitOnBlur is off, restoring the text', () => {
    const onSubmit = jest.fn();
    const onCancel = jest.fn();
    const onChange = jest.fn();
    const api = render(
      <Editable defaultValue="Title" defaultEditing submitOnBlur={false} onSubmit={onSubmit} onCancel={onCancel} onChange={onChange} />
    );
    fireEvent.changeText(api.getByDisplayValue('Title'), 'Edited');
    fireEvent(api.getByDisplayValue('Edited'), 'blur', { nativeEvent: {} });
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onSubmit).not.toHaveBeenCalled();
    expect(onChange).toHaveBeenLastCalledWith('Title');
    expect(api.getByText('Title')).toBeTruthy();
  });

  it('cancels back to the last submitted text, not the initial one', () => {
    const api = render(
      <Editable defaultValue="One">
        <Editable.Preview />
        <Editable.Input />
        <Editable.Control />
      </Editable>
    );
    fireEvent.press(api.getByLabelText('Edit'));
    fireEvent.changeText(api.getByDisplayValue('One'), 'Two');
    fireEvent.press(api.getByLabelText('Save'));
    expect(api.getByText('Two')).toBeTruthy();

    fireEvent.press(api.getByLabelText('Edit'));
    fireEvent.changeText(api.getByDisplayValue('Two'), 'Three');
    fireEvent.press(api.getByLabelText('Cancel'));
    expect(api.getByText('Two')).toBeTruthy();
  });

  it('shows each default trigger only in its mode', () => {
    const api = render(
      <Editable defaultValue="One">
        <Editable.Preview />
        <Editable.Input />
        <Editable.Control />
      </Editable>
    );
    expect(api.getByLabelText('Edit')).toBeTruthy();
    expect(api.queryByLabelText('Save')).toBeNull();
    expect(api.queryByLabelText('Cancel')).toBeNull();

    fireEvent.press(api.getByLabelText('Edit'));
    expect(api.queryByLabelText('Edit')).toBeNull();
    expect(api.getByLabelText('Save')).toBeTruthy();
    expect(api.getByLabelText('Cancel')).toBeTruthy();
  });

  it('ignores the blur caused by pressing a trigger', () => {
    const onSubmit = jest.fn();
    const onCancel = jest.fn();
    const api = render(
      <Editable defaultValue="One" defaultEditing onSubmit={onSubmit} onCancel={onCancel}>
        <Editable.Input />
        <Editable.Control />
      </Editable>
    );
    fireEvent.changeText(api.getByDisplayValue('One'), 'Two');
    fireEvent(api.getByLabelText('Cancel'), 'pressIn');
    fireEvent(api.getByDisplayValue('Two'), 'blur', { nativeEvent: {} });
    expect(onSubmit).not.toHaveBeenCalled();
    fireEvent.press(api.getByLabelText('Cancel'));
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it('clones a custom trigger child and keeps its own handler', () => {
    const own = jest.fn();
    const onSubmit = jest.fn();
    const api = render(
      <Editable defaultValue="One" activationMode="none" onSubmit={onSubmit}>
        <Editable.Preview />
        <Editable.Input />
        <Editable.EditTrigger>
          <Pressable onPress={own}><RNText>Rename</RNText></Pressable>
        </Editable.EditTrigger>
        <Editable.SubmitTrigger>
          <Pressable><RNText>Done</RNText></Pressable>
        </Editable.SubmitTrigger>
      </Editable>
    );
    // activationMode none: the preview itself does nothing.
    fireEvent.press(api.getByText('One'));
    expect(api.queryByDisplayValue('One')).toBeNull();

    fireEvent.press(api.getByText('Rename'));
    expect(own).toHaveBeenCalledTimes(1);
    expect(api.getByDisplayValue('One')).toBeTruthy();
    expect(api.queryByText('Rename')).toBeNull();

    fireEvent.press(api.getByText('Done'));
    expect(onSubmit).toHaveBeenCalledWith('One');
  });

  it('needs two quick presses in doublePress mode', () => {
    const now = jest.spyOn(Date, 'now');
    const api = render(<Editable defaultValue="Title" activationMode="doublePress" />);

    now.mockReturnValue(1000);
    fireEvent.press(api.getByText('Title'));
    expect(api.queryByDisplayValue('Title')).toBeNull();
    // Too slow: this is a new first press.
    now.mockReturnValue(2000);
    fireEvent.press(api.getByText('Title'));
    expect(api.queryByDisplayValue('Title')).toBeNull();
    now.mockReturnValue(2200);
    fireEvent.press(api.getByText('Title'));
    expect(api.getByDisplayValue('Title')).toBeTruthy();
    now.mockRestore();
  });

  it('cancels with Escape from a hardware keyboard', () => {
    const onCancel = jest.fn();
    const api = render(<Editable defaultValue="Title" defaultEditing onCancel={onCancel} />);
    fireEvent.changeText(api.getByDisplayValue('Title'), 'Draft');
    fireEvent(api.getByDisplayValue('Draft'), 'keyPress', { nativeEvent: { key: 'Escape' } });
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(api.getByText('Title')).toBeTruthy();
  });

  it('does not submit a multiline field on the return key', () => {
    const onSubmit = jest.fn();
    const api = render(<Editable defaultValue="Line" defaultEditing multiline onSubmit={onSubmit} />);
    const input = api.getByDisplayValue('Line');
    expect(input.props.multiline).toBe(true);
    expect(input.props.submitBehavior).toBe('newline');
    fireEvent(input, 'submitEditing', { nativeEvent: { text: 'Line' } });
    expect(onSubmit).not.toHaveBeenCalled();
    fireEvent(input, 'keyPress', { nativeEvent: { key: 'Enter', ctrlKey: true } });
    expect(onSubmit).toHaveBeenCalledWith('Line');
  });

  it('shows the placeholder, muted, when empty', () => {
    const filled = render(<Editable defaultValue="Title" placeholder="Add a title" />);
    const empty = render(<Editable placeholder="Add a title" />);
    const placeholder = empty.getByText('Add a title');
    expect(flat(placeholder.props.style).color).not.toBe(flat(filled.getByText('Title').props.style).color);

    fireEvent.press(placeholder);
    expect(empty.getByPlaceholderText('Add a title').props.value).toBe('');
  });

  it('is not editable while disabled or read-only', () => {
    for (const props of [{ disabled: true }, { readOnly: true }]) {
      const api = render(
        <Editable defaultValue="Title" {...props}>
          <Editable.Preview />
          <Editable.Input />
          <Editable.Control />
        </Editable>
      );
      fireEvent.press(api.getByText('Title'));
      fireEvent.press(api.getByLabelText('Edit'));
      expect(api.queryByDisplayValue('Title')).toBeNull();
      api.unmount();
    }
  });

  it('supports a controlled value', () => {
    function Controlled({ onSubmit }: { onSubmit: (value: string) => void }) {
      const [value, setValue] = React.useState('Title');
      return <Editable value={value} onChange={(next) => setValue(next.toUpperCase())} onSubmit={onSubmit} defaultEditing />;
    }
    const onSubmit = jest.fn();
    const api = render(<Controlled onSubmit={onSubmit} />);
    fireEvent.changeText(api.getByDisplayValue('Title'), 'abc');
    const input = api.getByDisplayValue('ABC');
    fireEvent(input, 'submitEditing', { nativeEvent: { text: 'ABC' } });
    expect(onSubmit).toHaveBeenCalledWith('ABC');
  });

  it('supports controlled editing', () => {
    const onEditingChange = jest.fn();
    const api = render(<Editable defaultValue="Title" editing={false} onEditingChange={onEditingChange} />);
    fireEvent.press(api.getByText('Title'));
    // The parent has not agreed yet.
    expect(onEditingChange).toHaveBeenCalledWith(true);
    expect(api.queryByDisplayValue('Title')).toBeNull();

    api.rerender(<Editable defaultValue="Title" editing onEditingChange={onEditingChange} />);
    fireEvent.changeText(api.getByDisplayValue('Title'), 'Draft');
    fireEvent(api.getByDisplayValue('Draft'), 'keyPress', { nativeEvent: { key: 'Escape' } });
    expect(onEditingChange).toHaveBeenLastCalledWith(false);
    api.rerender(<Editable defaultValue="Title" editing={false} onEditingChange={onEditingChange} />);
    // Reverted to what it was when the parent turned editing on.
    expect(api.getByText('Title')).toBeTruthy();
  });

  it('typesets the input like the preview', () => {
    const api = render(<Editable defaultValue="Title" size={22} fw="bold" />);
    const preview = flat(api.getByText('Title').props.style);
    fireEvent.press(api.getByText('Title'));
    const input = flat(api.getByDisplayValue('Title').props.style);
    expect(input.fontSize).toBe(22);
    expect(preview.fontSize).toBe(22);
    expect(input.fontWeight).toBe('700');
    expect(preview.fontWeight).toBe('700');
  });

  it('autofocuses, names the input and passes selectAllOnFocus', () => {
    const api = render(<Editable defaultValue="Title" defaultEditing selectAllOnFocus accessibilityLabel="Document title" />);
    const input = api.getByLabelText('Document title');
    expect(input.props.autoFocus).toBe(true);
    expect(input.props.selectTextOnFocus).toBe(true);
  });

  it('gives custom parts the state through useEditableContext', () => {
    function Status() {
      const { editing, value, isEmpty, submit } = useEditableContext();
      return <RNText onPress={submit}>{`${editing ? 'editing' : 'idle'}:${value}:${isEmpty}`}</RNText>;
    }
    const onSubmit = jest.fn();
    const api = render(
      <Editable defaultValue="A" defaultEditing onSubmit={onSubmit}>
        <Editable.Input />
        <Status />
      </Editable>
    );
    fireEvent.press(api.getByText('editing:A:false'));
    expect(onSubmit).toHaveBeenCalledWith('A');
    expect(api.getByText('idle:A:false')).toBeTruthy();
  });

  it('accepts a render function in Control', () => {
    const api = render(
      <Editable defaultValue="A">
        <Editable.Preview />
        <Editable.Input />
        <Editable.Control>
          {({ editing }) => <RNText>{editing ? 'EDITING' : 'IDLE'}</RNText>}
        </Editable.Control>
      </Editable>
    );
    expect(api.getByText('IDLE')).toBeTruthy();
    fireEvent.press(api.getByText('A'));
    expect(api.getByText('EDITING')).toBeTruthy();
  });

  it('throws a clear error for a part outside Editable', () => {
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Editable.Preview />)).toThrow('useEditableContext must be used inside <Editable>.');
    spy.mockRestore();
  });
});
