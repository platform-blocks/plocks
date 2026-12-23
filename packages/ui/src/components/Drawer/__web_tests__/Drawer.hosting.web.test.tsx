import React, { useState } from 'react';
import { Pressable, Text, TextInput } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { Drawer } from '../Drawer';
import type { DrawerProps } from '../types';
import { Dialog } from '../../Dialog/Dialog';
import { OverlayProvider } from '../../../core/providers/OverlayProvider';
import { OverlayRenderer } from '../../../core/providers/OverlayRenderer';
import { __resetOverlayHostsForTests } from '../../../core/overlay/OverlayHost';
import { __resetLayerStackForTests } from '../../../core/overlay/layerStack';

beforeEach(() => {
  __resetLayerStackForTests();
  __resetOverlayHostsForTests();
});

async function settle(ms = 150) {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, ms));
  });
}

function Page(props: Partial<DrawerProps>) {
  const [opened, setOpened] = useState(false);
  return (
    <OverlayProvider>
      <Pressable role="button" accessibilityLabel="Open filters" onPress={() => setOpened(true)}>
        <Text>Open filters</Text>
      </Pressable>
      <Pressable role="button" accessibilityLabel="Page action"><Text>Page action</Text></Pressable>
      <Drawer opened={opened} title="Filters" transitionDuration={0} withOverlay={false} onClose={() => setOpened(false)} {...props}>
        <TextInput accessibilityLabel="Search" />
        <Pressable role="button" accessibilityLabel="Apply"><Text>Apply</Text></Pressable>
      </Drawer>
      <OverlayRenderer />
    </OverlayProvider>
  );
}

async function open() {
  const trigger = screen.getByRole('button', { name: 'Open filters' });
  act(() => trigger.focus());
  fireEvent.click(trigger);
  await settle();
  return trigger;
}

describe('non-modal Drawer focus (web)', () => {
  it('returns focus to the opener when closed with focus inside it', async () => {
    render(<Page />);
    const trigger = await open();
    // Opening did not take focus.
    expect(document.activeElement).toBe(trigger);

    const search = screen.getByLabelText('Search');
    act(() => search.focus());
    fireEvent.keyDown(search, { key: 'Escape' });
    await settle();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('returns focus from the close button too', async () => {
    render(<Page />);
    const trigger = await open();
    const close = screen.getByRole('button', { name: 'Close drawer' });
    act(() => close.focus());
    fireEvent.click(close);
    await settle();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('leaves focus alone when it is on the page, and with returnFocus={false}', async () => {
    const first = render(<Page />);
    await open();
    const action = screen.getByRole('button', { name: 'Page action' });
    act(() => action.focus());
    fireEvent.keyDown(action, { key: 'Escape' });
    await settle();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(action);
    first.unmount();

    render(<Page returnFocus={false} />);
    const trigger = await open();
    const search = screen.getByLabelText('Search');
    act(() => search.focus());
    fireEvent.keyDown(search, { key: 'Escape' });
    await settle();
    expect(document.activeElement).not.toBe(trigger);
  });

  it('trapFocus opts in: focus moves in, Tab cycles inside, and the page still takes clicks', async () => {
    render(<Page trapFocus />);
    const trigger = await open();
    const dialog = screen.getByRole('dialog', { name: 'Filters' });
    expect(dialog.getAttribute('aria-modal')).not.toBe('true');
    expect(dialog.contains(document.activeElement)).toBe(true);

    const apply = screen.getByRole('button', { name: 'Apply' });
    const close = screen.getByRole('button', { name: 'Close drawer' });
    act(() => apply.focus());
    fireEvent.keyDown(apply, { key: 'Tab' });
    expect(document.activeElement).toBe(close);
    fireEvent.keyDown(close, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(apply);

    fireEvent.keyDown(apply, { key: 'Escape' });
    await settle();
    expect(document.activeElement).toBe(trigger);
  });
});

describe('non-modal Drawer with a Dialog open (web)', () => {
  function App({ nested = false }: { nested?: boolean }) {
    const [dialogOpened, setDialogOpened] = useState(false);
    const [drawerOpened, setDrawerOpened] = useState(false);
    const panel = (
      <Drawer opened={drawerOpened} title="Filters" transitionDuration={0} withOverlay={false} onClose={() => setDrawerOpened(false)}>
        <TextInput accessibilityLabel="Search" />
      </Drawer>
    );
    const openDrawer = (
      <Pressable role="button" accessibilityLabel="Open filters" onPress={() => setDrawerOpened(true)}>
        <Text>Open filters</Text>
      </Pressable>
    );
    return (
      <OverlayProvider>
        <Pressable role="button" accessibilityLabel="Open dialog" onPress={() => setDialogOpened(true)}>
          <Text>Open dialog</Text>
        </Pressable>
        {openDrawer}
        <Dialog opened={dialogOpened} title="Edit" transitionDuration={0} onClose={() => setDialogOpened(false)}>
          <Pressable role="button" accessibilityLabel="Filters from dialog" onPress={() => setDrawerOpened(true)}>
            <Text>Filters from dialog</Text>
          </Pressable>
          {nested ? panel : null}
        </Dialog>
        {nested ? null : panel}
        <OverlayRenderer />
      </OverlayProvider>
    );
  }

  it.each([false, true])('opened over the dialog it lives in the dialog element (rendered inside it: %s); Escape closes it first', async (nested) => {
    render(<App nested={nested} />);
    fireEvent.click(screen.getByRole('button', { name: 'Open dialog' }));
    await settle();
    const opener = screen.getByRole('button', { name: 'Filters from dialog' });
    act(() => opener.focus());
    fireEvent.click(opener);
    await settle();

    const dialog = screen.getByRole('dialog', { name: 'Edit' });
    const drawer = screen.getByRole('dialog', { name: 'Filters' });
    expect(dialog.contains(drawer)).toBe(true);

    // Focus can move into the drawer without the dialog's trap pulling it back.
    const search = screen.getByLabelText('Search');
    act(() => search.focus());
    expect(document.activeElement).toBe(search);

    fireEvent.keyDown(search, { key: 'Escape' });
    await settle();
    expect(screen.queryByRole('dialog', { name: 'Filters' })).toBeNull();
    expect(screen.getByRole('dialog', { name: 'Edit' })).toBeTruthy();
    expect(document.activeElement).toBe(opener);

    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    await settle();
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('already open, it stays outside a dialog opened later, and Escape closes the dialog first', async () => {
    render(<App />);
    fireEvent.click(screen.getByRole('button', { name: 'Open filters' }));
    await settle();
    const search = screen.getByLabelText('Search') as HTMLInputElement;
    fireEvent.change(search, { target: { value: 'boots' } });

    fireEvent.click(screen.getByRole('button', { name: 'Open dialog' }));
    await settle();
    const dialog = screen.getByRole('dialog', { name: 'Edit' });
    expect(dialog.contains(screen.getByLabelText('Search'))).toBe(false);
    expect(screen.getByLabelText('Search')).toBe(search);
    expect(search.value).toBe('boots');

    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    await settle();
    expect(screen.queryByRole('dialog', { name: 'Edit' })).toBeNull();
    expect(screen.getByLabelText('Search')).toBe(search);
  });
});

describe('Drawer: adding and removing the footer while open (web)', () => {
  function Harness({ mode, ...props }: Partial<DrawerProps> & { mode: 'prop' | 'child' }) {
    const [withFooter, setWithFooter] = useState(false);
    const apply = <Pressable role="button" accessibilityLabel="Apply"><Text>Apply</Text></Pressable>;
    return (
      <OverlayProvider>
        <Drawer opened title="Filters" transitionDuration={0} footer={mode === 'prop' && withFooter ? apply : undefined} {...props}>
          <TextInput accessibilityLabel="Search" onChangeText={(text) => setWithFooter(text.endsWith('!'))} />
          {mode === 'child' && withFooter && <Drawer.Footer>{apply}</Drawer.Footer>}
        </Drawer>
        <OverlayRenderer />
      </OverlayProvider>
    );
  }
  function scrollerOf(node: HTMLElement): HTMLElement | null {
    for (let current = node.parentElement; current; current = current.parentElement) {
      // react-native-web styles are atomic classes named after the property.
      if (/\br-overflowY-/.test(current.className)) return current;
    }
    return null;
  }

  it.each([
    ['prop', {}],
    ['child', {}],
    ['child', { withOverlay: false }],
  ] as const)('footer as %s %j keeps the field, its value, focus and the scroll offset', async (mode, props) => {
    render(<Harness mode={mode} {...props} />);
    await settle();
    const input = screen.getByLabelText('Search') as HTMLInputElement;
    const scroller = scrollerOf(input);
    expect(scroller).not.toBeNull();
    act(() => input.focus());
    scroller!.scrollTop = 48;

    for (const [value, shown] of [['boots!', true], ['boots', false], ['boots!', true]] as const) {
      fireEvent.change(input, { target: { value } });
      await settle(20);
      expect(screen.queryByRole('button', { name: 'Apply' }) !== null).toBe(shown);
      expect(screen.getByLabelText('Search')).toBe(input);
      expect(input.value).toBe(value);
      expect(document.activeElement).toBe(input);
      expect(scrollerOf(input)).toBe(scroller);
      expect(scroller!.scrollTop).toBe(48);
    }
  });
});
