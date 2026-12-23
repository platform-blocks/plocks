import React, { useState } from 'react';
import { Pressable, Text, TextInput } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { Dialog } from '../Dialog';
import type { DialogProps } from '../types';
import { OverlayProvider } from '../../../core/providers/OverlayProvider';
import { OverlayRenderer } from '../../../core/providers/OverlayRenderer';
import { __resetLayerStackForTests } from '../../../core/overlay/layerStack';

beforeEach(() => __resetLayerStackForTests());

async function settle(ms = 150) {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
}

function Harness({ mode, initialFooter = false, ...props }: Partial<DialogProps> & { mode: 'prop' | 'child'; initialFooter?: boolean }) {
  const [withFooter, setWithFooter] = useState(initialFooter);
  const save = <Pressable role="button" accessibilityLabel="Save"><Text>Save</Text></Pressable>;
  return (
    <OverlayProvider>
      <Dialog
        opened
        title="Edit"
        transitionDuration={0}
        onClose={() => {}}
        footer={mode === 'prop' && withFooter ? save : undefined}
        {...props}
      >
        {/* Toggled from inside the dialog, as a form that grows actions would. */}
        <TextInput accessibilityLabel="Name" onChangeText={(text) => setWithFooter(text.endsWith('!'))} />
        <Text>Body</Text>
        {mode === 'child' && withFooter && <Dialog.Footer>{save}</Dialog.Footer>}
      </Dialog>
      <OverlayRenderer />
    </OverlayProvider>
  );
}

/** The nearest ancestor react-native-web renders a ScrollView as. */
function scrollerOf(node: HTMLElement): HTMLElement | null {
  for (let current = node.parentElement; current; current = current.parentElement) {
    // react-native-web styles are atomic classes named after the property.
    if (/\br-overflowY-/.test(current.className)) return current;
  }
  return null;
}

async function expectStable(ui: React.ReactElement) {
  render(ui);
  await settle();
  const input = screen.getByLabelText('Name') as HTMLInputElement;
  const scroller = scrollerOf(input);
  expect(scroller).not.toBeNull();
  act(() => input.focus());
  scroller!.scrollTop = 48;

  // Typing "!" adds the footer, removing it takes the footer away again.
  for (const [value, shown] of [['draft!', true], ['draft', false], ['draft!', true]] as const) {
    fireEvent.change(input, { target: { value } });
    await settle(20);
    expect(screen.queryByRole('button', { name: 'Save' }) !== null).toBe(shown);
    const now = screen.getByLabelText('Name') as HTMLInputElement;
    expect(now).toBe(input);
    expect(now.value).toBe(value);
    expect(document.activeElement).toBe(input);
    expect(scrollerOf(now)).toBe(scroller);
    expect(scroller!.scrollTop).toBe(48);
  }
}

describe('Dialog: adding and removing the footer while open (web)', () => {
  describe.each(['prop', 'child'] as const)('footer as %s', (mode) => {
    it('bottom sheet keeps the field, its value, focus and the scroll offset', async () => {
      await expectStable(<Harness mode={mode} variant="bottomsheet" />);
    });

    it('scrollable modal dialog does too', async () => {
      await expectStable(<Harness mode={mode} scrollable />);
    });

    it('scrollable fullscreen dialog does too', async () => {
      await expectStable(<Harness mode={mode} variant="fullscreen" scrollable />);
    });
  });

  it('a modal dialog that opened with a footer keeps the field when the footer goes and returns', async () => {
    render(<Harness mode="child" initialFooter />);
    await settle();
    const input = screen.getByLabelText('Name') as HTMLInputElement;
    const scroller = scrollerOf(input);
    expect(scroller).not.toBeNull();
    act(() => input.focus());

    for (const [value, shown] of [['draft', false], ['draft!', true]] as const) {
      fireEvent.change(input, { target: { value } });
      await settle(20);
      expect(screen.queryByRole('button', { name: 'Save' }) !== null).toBe(shown);
      expect(screen.getByLabelText('Name')).toBe(input);
      expect(document.activeElement).toBe(input);
      expect(scrollerOf(input)).toBe(scroller);
    }
  });
});
