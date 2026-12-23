import React, { useState } from 'react';
import { Pressable, Text, TextInput } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { Drawer } from '../Drawer';
import type { DrawerProps } from '../types';
import { OverlayProvider } from '../../../core/providers/OverlayProvider';
import { OverlayRenderer } from '../../../core/providers/OverlayRenderer';
import { __resetLayerStackForTests } from '../../../core/overlay/layerStack';

beforeEach(() => __resetLayerStackForTests());

async function settle() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 150));
  });
}

function Harness({ onClose, ...props }: Partial<DrawerProps>) {
  const [opened, setOpened] = useState(false);
  const [clicks, setClicks] = useState(0);
  return (
    <OverlayProvider>
      <Pressable role="button" accessibilityLabel="Open filters" onPress={() => setOpened(true)}>
        <Text>Open filters</Text>
      </Pressable>
      <Pressable role="button" accessibilityLabel="Page action" onPress={() => setClicks((value) => value + 1)}>
        <Text>{`Page clicks ${clicks}`}</Text>
      </Pressable>
      <Drawer
        opened={opened}
        title="Filters"
        transitionDuration={0}
        onClose={() => {
          onClose?.();
          setOpened(false);
        }}
        {...props}
      >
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

describe('Drawer (react-native-web DOM)', () => {
  it('is a modal dialog named by its title with a labelled close button', async () => {
    render(<Harness />);
    await open();
    const dialog = screen.getByRole('dialog', { name: 'Filters' });
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(screen.getAllByRole('dialog')).toHaveLength(1);
    expect(screen.getByRole('button', { name: 'Close drawer' })).toBeTruthy();
    expect(screen.getByRole('heading', { name: 'Filters' }).tagName).toBe('H2');
  });

  it('moves focus in, traps Tab, closes on Escape and restores focus', async () => {
    const onClose = jest.fn();
    render(<Harness onClose={onClose} />);
    const trigger = await open();
    const dialog = screen.getByRole('dialog', { name: 'Filters' });
    expect(dialog.contains(document.activeElement)).toBe(true);

    const apply = screen.getByRole('button', { name: 'Apply' });
    const close = screen.getByRole('button', { name: 'Close drawer' });
    act(() => apply.focus());
    fireEvent.keyDown(apply, { key: 'Tab' });
    expect(document.activeElement).toBe(close);
    fireEvent.keyDown(close, { key: 'Tab', shiftKey: true });
    expect(document.activeElement).toBe(apply);

    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    await settle();
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(trigger);
  });

  it('closeOnEscape={false} ignores Escape; trapFocus={false} lets Tab leave', async () => {
    const onClose = jest.fn();
    render(<Harness onClose={onClose} closeOnEscape={false} trapFocus={false} />);
    await open();
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    await settle();
    expect(onClose).not.toHaveBeenCalled();

    const apply = screen.getByRole('button', { name: 'Apply' });
    act(() => apply.focus());
    const event = fireEvent.keyDown(apply, { key: 'Tab' });
    // Not prevented: the browser moves focus on.
    expect(event).toBe(true);
    expect(document.activeElement).toBe(apply);
  });

  it('Escape runs the close guard with reason escape-key', async () => {
    const onClose = jest.fn();
    let allow = false;
    const onBeforeClose = jest.fn(() => allow);
    render(<Harness onClose={onClose} onBeforeClose={onBeforeClose} />);
    await open();

    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    await settle();
    expect(onBeforeClose).toHaveBeenCalledWith('escape-key');
    expect(onClose).not.toHaveBeenCalled();
    expect(screen.getByRole('dialog', { name: 'Filters' })).toBeTruthy();

    allow = true;
    fireEvent.click(screen.getByRole('button', { name: 'Close drawer' }));
    await settle();
    expect(onBeforeClose).toHaveBeenLastCalledWith('close-button');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  describe('non-modal (withOverlay={false})', () => {
    it('is a non-modal dialog that neither takes nor traps focus, and leaves the page usable', async () => {
      render(<Harness withOverlay={false} />);
      const trigger = await open();
      const dialog = screen.getByRole('dialog', { name: 'Filters' });
      expect(dialog.getAttribute('aria-modal')).not.toBe('true');
      expect(screen.queryByTestId('drawer-backdrop')).toBeNull();
      expect(document.activeElement).toBe(trigger);

      const apply = screen.getByRole('button', { name: 'Apply' });
      act(() => apply.focus());
      expect(fireEvent.keyDown(apply, { key: 'Tab' })).toBe(true);
      expect(document.activeElement).toBe(apply);

      fireEvent.click(screen.getByRole('button', { name: 'Page action' }));
      expect(screen.getByText('Page clicks 1')).toBeTruthy();
      expect(screen.getByRole('dialog', { name: 'Filters' })).toBeTruthy();
    });

    it('still closes on Escape', async () => {
      const onClose = jest.fn();
      render(<Harness withOverlay={false} onClose={onClose} />);
      await open();
      fireEvent.keyDown(document.body, { key: 'Escape' });
      await settle();
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(screen.queryByRole('dialog')).toBeNull();
    });
  });

  it('keepMounted keeps the content in the DOM, hidden, while closed', async () => {
    render(<Harness keepMounted />);
    const search = screen.getByLabelText('Search') as HTMLInputElement;
    expect(search).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
    fireEvent.change(search, { target: { value: 'boots' } });

    await open();
    expect(screen.getByRole('dialog', { name: 'Filters' })).toBeTruthy();
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' });
    await settle();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect((screen.getByLabelText('Search') as HTMLInputElement).value).toBe('boots');
    expect(screen.getByLabelText('Search')).toBe(search);
  });
});
