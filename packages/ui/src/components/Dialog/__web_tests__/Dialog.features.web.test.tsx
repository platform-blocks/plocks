import React, { useState } from 'react';
import { Pressable, Text } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { Dialog } from '../Dialog';
import { DialogProvider, useDialog } from '../DialogContext';
import { DialogRenderer } from '../DialogRenderer';
import { useDialogCloseGuard } from '../closeGuard';
import { OverlayProvider } from '../../../core/providers/OverlayProvider';
import { OverlayRenderer } from '../../../core/providers/OverlayRenderer';
import { __resetLayerStackForTests } from '../../../core/overlay/layerStack';

beforeEach(() => __resetLayerStackForTests());

async function settle(ms = 150) {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
}

function Host({ children }: { children: React.ReactNode }) {
  return (
    <OverlayProvider>
      {children}
      <OverlayRenderer />
    </OverlayProvider>
  );
}

describe('Dialog close guard (web)', () => {
  it('Escape runs the guard with reason escape-key and stays open when refused', async () => {
    const onClose = jest.fn();
    let allow = false;
    const onBeforeClose = jest.fn(() => allow);
    render(
      <Host>
        <Dialog opened title="Edit" transitionDuration={0} onClose={onClose} onBeforeClose={onBeforeClose}>
          <Text>Body</Text>
        </Dialog>
      </Host>
    );
    await settle();

    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    await settle();
    expect(onBeforeClose).toHaveBeenCalledWith('escape-key');
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog', { name: 'Edit' })).toBeTruthy();

    allow = true;
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    await settle();
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('a pending async guard swallows repeated Escape presses', async () => {
    const onClose = jest.fn();
    let resolve: (allowed: boolean) => void = () => {};
    function Form() {
      useDialogCloseGuard(() => new Promise<boolean>((r) => { resolve = r; }));
      return <Text>Form</Text>;
    }
    const guardSpy = jest.fn();
    render(
      <Host>
        <Dialog opened title="Edit" transitionDuration={0} onClose={onClose} onBeforeClose={(reason) => { guardSpy(reason); return true; }}>
          <Form />
        </Dialog>
      </Host>
    );
    await settle();

    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    fireEvent.click(screen.getByRole('button', { name: 'Close dialog' }));
    expect(guardSpy).toHaveBeenCalledTimes(1);
    expect(onClose).not.toHaveBeenCalled();

    await act(async () => {
      resolve(false);
    });
    await settle();
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Close dialog' }));
    expect(guardSpy).toHaveBeenLastCalledWith('close-button');
    await act(async () => {
      resolve(true);
    });
    await settle();
    expect(onClose).toHaveBeenCalledTimes(1);
  });
});

describe('Dialog footer (web)', () => {
  it('keeps footer actions inside the dialog and its Tab cycle', async () => {
    render(
      <Host>
        <Dialog
          opened
          title="Edit"
          transitionDuration={0}
          onClose={() => {}}
          footer={<Pressable role="button" accessibilityLabel="Save"><Text>Save</Text></Pressable>}
        >
          <Text>Body</Text>
        </Dialog>
      </Host>
    );
    await settle();
    const dialog = screen.getByRole('dialog', { name: 'Edit' });
    const save = screen.getByRole('button', { name: 'Save' });
    const close = screen.getByRole('button', { name: 'Close dialog' });
    expect(dialog.contains(save)).toBe(true);

    act(() => save.focus());
    fireEvent.keyDown(save, { key: 'Tab' });
    expect(document.activeElement).toBe(close);
  });
});

describe('Dialog snap-point handle (web)', () => {
  function Sheet({ onChange }: { onChange: (index: number) => void }) {
    return (
      <Host>
        <Dialog
          opened
          variant="bottomsheet"
          title="Details"
          transitionDuration={0}
          snapPoints={[0.25, 0.5, 1]}
          onActiveSnapPointChange={onChange}
          onClose={() => {}}
        >
          <Text>Body</Text>
        </Dialog>
      </Host>
    );
  }

  it('is a focusable slider with value text, inside the dialog', async () => {
    render(<Sheet onChange={() => {}} />);
    await settle();
    const handle = screen.getByRole('slider', { name: 'Resize sheet' });
    expect(handle.getAttribute('tabindex')).toBe('0');
    expect(handle.getAttribute('aria-valuenow')).toBe('0');
    expect(handle.getAttribute('aria-valuemax')).toBe('2');
    expect(handle.getAttribute('aria-valuetext')).toBe('25%');
    expect(handle.getAttribute('aria-orientation')).toBe('vertical');
    expect(screen.getByRole('dialog', { name: 'Details' }).contains(handle)).toBe(true);
  });

  it('Arrow Up / Down, Home and End move between snap points', async () => {
    const onChange = jest.fn();
    render(<Sheet onChange={onChange} />);
    await settle();
    const handle = () => screen.getByRole('slider', { name: 'Resize sheet' });
    act(() => handle().focus());

    fireEvent.keyDown(handle(), { key: 'ArrowUp' });
    expect(onChange).toHaveBeenLastCalledWith(1);
    expect(handle().getAttribute('aria-valuetext')).toBe('50%');

    fireEvent.keyDown(handle(), { key: 'End' });
    expect(onChange).toHaveBeenLastCalledWith(2);
    expect(handle().getAttribute('aria-valuetext')).toBe('100%');

    fireEvent.keyDown(handle(), { key: 'ArrowUp' });
    expect(onChange).toHaveBeenCalledTimes(2);

    fireEvent.keyDown(handle(), { key: 'ArrowDown' });
    expect(onChange).toHaveBeenLastCalledWith(1);
    fireEvent.keyDown(handle(), { key: 'Home' });
    expect(onChange).toHaveBeenLastCalledWith(0);
    // Arrow keys on the handle never close the sheet.
    expect(screen.getByRole('dialog', { name: 'Details' })).toBeTruthy();
  });

  it('keeps the handle out of the accessibility tree without snap points', async () => {
    render(
      <Host>
        <Dialog opened variant="bottomsheet" title="Details" transitionDuration={0} onClose={() => {}}>
          <Text>Body</Text>
        </Dialog>
      </Host>
    );
    await settle();
    expect(screen.queryByRole('slider')).toBeNull();
  });
});

describe('Dialog stacking (web)', () => {
  function Opener() {
    const { openDialog } = useDialog();
    return (
      <Pressable
        role="button"
        accessibilityLabel="Open both"
        onPress={() => {
          openDialog({ id: 'first', variant: 'modal', title: 'First', content: <Text>First body</Text> });
          openDialog({ id: 'second', variant: 'modal', title: 'Second', content: <Text>Second body</Text> });
        }}
      >
        <Text>Open both</Text>
      </Pressable>
    );
  }
  function App({ withStackTransform }: { withStackTransform?: boolean }) {
    return (
      <Host>
        <DialogProvider withStackTransform={withStackTransform}>
          <Opener />
          <DialogRenderer />
        </DialogProvider>
      </Host>
    );
  }

  it('shows only the top dialog by default', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Open both' }));
    await settle();
    expect(screen.queryByText('First body')).toBeNull();
    expect(screen.getByText('Second body')).toBeTruthy();
  });

  it('with withStackTransform keeps both, and Escape closes only the topmost each time', async () => {
    render(<App withStackTransform />);
    fireEvent.click(screen.getByRole('button', { name: 'Open both' }));
    await settle();
    expect(screen.getByText('First body')).toBeTruthy();
    expect(screen.getByText('Second body')).toBeTruthy();

    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
    // Provider dialogs run their real exit transition.
    await settle(600);
    expect(screen.queryByText('Second body')).toBeNull();
    expect(screen.getByText('First body')).toBeTruthy();

    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
    // Provider dialogs run their real exit transition.
    await settle(600);
    expect(screen.queryByText('First body')).toBeNull();
  });

  it('a press on the lower dialog\'s backdrop cannot reach it under the top one', async () => {
    const onCloseOuter = jest.fn();
    const onCloseInner = jest.fn();
    function Nested() {
      const [inner, setInner] = useState(true);
      return (
        <Host>
          <Dialog opened withStackTransform title="Outer" transitionDuration={0} onClose={onCloseOuter}>
            <Text>Outer body</Text>
            <Dialog opened={inner} withStackTransform title="Inner" transitionDuration={0} onClose={() => { onCloseInner(); setInner(false); }}>
              <Text>Inner body</Text>
            </Dialog>
          </Dialog>
        </Host>
      );
    }
    render(<Nested />);
    await settle();
    const backdrops = screen.getAllByTestId('dialog-backdrop');
    expect(backdrops).toHaveLength(2);
    // The inner dialog's window is later in the document, so it paints (and takes presses) on top.
    const position = backdrops[0].compareDocumentPosition(backdrops[1]);
    expect(position & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    fireEvent.click(backdrops[1]);
    await settle();
    expect(onCloseInner).toHaveBeenCalledTimes(1);
    expect(onCloseOuter).not.toHaveBeenCalled();
  });
});
