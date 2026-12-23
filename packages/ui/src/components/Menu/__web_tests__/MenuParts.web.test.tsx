import React from 'react';
import { Pressable, Text } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { Menu } from '../Menu';
import { OverlayProvider } from '../../../core/providers/OverlayProvider';
import { OverlayRenderer } from '../../../core/providers/OverlayRenderer';
import { __resetLayerStackForTests } from '../../../core/overlay/layerStack';

// jsdom has no layout; give every element a box so the positioner can place the menu.
const originalRect = Element.prototype.getBoundingClientRect;
const originalScrollIntoView = Element.prototype.scrollIntoView;
const scrollIntoView = jest.fn();

/** A stand-in IntersectionObserver the test drives by hand. */
class FakeIntersectionObserver {
  static instances: FakeIntersectionObserver[] = [];
  elements: Element[] = [];
  disconnected = false;
  constructor(private callback: (entries: Array<{ isIntersecting: boolean; target: Element }>) => void) {
    FakeIntersectionObserver.instances.push(this);
  }
  observe(element: Element) { this.elements.push(element); }
  unobserve() {}
  disconnect() { this.disconnected = true; }
  emit(isIntersecting: boolean) {
    this.callback(this.elements.map((target) => ({ isIntersecting, target })));
  }
}

beforeAll(() => {
  Element.prototype.getBoundingClientRect = function getBoundingClientRect() {
    return { x: 20, y: 40, top: 40, left: 20, right: 180, bottom: 80, width: 160, height: 40, toJSON: () => ({}) } as DOMRect;
  };
  Element.prototype.scrollIntoView = scrollIntoView;
  (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver = FakeIntersectionObserver;
});
afterAll(() => {
  Element.prototype.getBoundingClientRect = originalRect;
  Element.prototype.scrollIntoView = originalScrollIntoView;
  delete (globalThis as { IntersectionObserver?: unknown }).IntersectionObserver;
});

beforeEach(() => {
  __resetLayerStackForTests();
  FakeIntersectionObserver.instances = [];
  scrollIntoView.mockClear();
});

async function settle() {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 150));
  });
}

function Shell({ children, ...props }: Partial<React.ComponentProps<typeof Menu>> & { children: React.ReactNode }) {
  return (
    <OverlayProvider>
      <Menu {...props}>
        <Pressable role="button" accessibilityLabel="Actions"><Text>Actions</Text></Pressable>
        <Menu.Dropdown>{children}</Menu.Dropdown>
      </Menu>
      <OverlayRenderer />
    </OverlayProvider>
  );
}

async function open() {
  const trigger = screen.getByRole('button', { name: 'Actions' });
  act(() => trigger.focus());
  fireEvent.click(trigger);
  await settle();
}

const liveObserver = () => FakeIntersectionObserver.instances.filter((observer) => !observer.disconnected).pop()!;

describe('Menu.Item description', () => {
  it('renders a second line that is part of the accessible name', async () => {
    render(<Shell><Menu.Item description="Visible to everyone">Public</Menu.Item><Menu.Item>Private</Menu.Item></Shell>);
    await open();
    const item = screen.getByRole('menuitem', { name: /Public/ });
    expect(item.textContent).toBe('PublicVisible to everyone');
    expect(screen.getByRole('menuitem', { name: /^Public\s*Visible to everyone$/ })).toBe(item);
    // Typeahead still matches on the label.
    fireEvent.keyDown(document.activeElement!, { key: 'p' });
    fireEvent.keyDown(document.activeElement!, { key: 'r' });
    expect(document.activeElement).toBe(screen.getByRole('menuitem', { name: 'Private' }));
  });
});

describe('Menu.Empty', () => {
  it('is a polite status region inside the open menu', async () => {
    render(<Shell><Menu.Empty>No results</Menu.Empty></Shell>);
    await open();
    const status = screen.getByRole('status');
    expect(status.textContent).toBe('No results');
    expect(status.getAttribute('aria-live')).toBe('polite');
    expect(screen.getByRole('menu').contains(status)).toBe(true);
    expect(status.getAttribute('aria-busy')).toBeNull();
  });

  it('shows the loader and a default message while loading', async () => {
    render(<Shell><Menu.Empty loading /></Shell>);
    await open();
    const status = screen.getByRole('status');
    expect(status.getAttribute('aria-busy')).toBe('true');
    expect(status.textContent).toContain('Loading');
  });
});

describe('Menu.LoadMore', () => {
  it('loads when it scrolls into view, is focused or is pressed, and keeps the menu open', async () => {
    const onLoadMore = jest.fn();
    render(<Shell><Menu.Item>One</Menu.Item><Menu.LoadMore onLoadMore={onLoadMore} /></Shell>);
    await open();
    const row = screen.getByRole('menuitem', { name: 'Load more' });
    expect(onLoadMore).not.toHaveBeenCalled();

    act(() => liveObserver().emit(false));
    expect(onLoadMore).not.toHaveBeenCalled();
    act(() => liveObserver().emit(true));
    expect(onLoadMore).toHaveBeenCalledTimes(1);

    // Arrow keys reach it like any item; focus asks for the next page.
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(row);
    expect(onLoadMore).toHaveBeenCalledTimes(2);

    fireEvent.click(row);
    expect(onLoadMore).toHaveBeenCalledTimes(3);
    await settle();
    expect(screen.getByRole('menu')).toBeTruthy();
  });

  it('holds further requests and shows the loader while loading', async () => {
    const onLoadMore = jest.fn();
    render(<Shell><Menu.Item>One</Menu.Item><Menu.LoadMore loading onLoadMore={onLoadMore} /></Shell>);
    await open();
    const row = screen.getByRole('menuitem', { name: /Loading/ });
    expect(row.getAttribute('aria-busy')).toBe('true');
    expect(row.querySelector('[role="progressbar"]')).not.toBeNull();
    act(() => liveObserver().emit(true));
    fireEvent.click(row);
    expect(onLoadMore).not.toHaveBeenCalled();
  });
});

describe('Menu.ScrollArea', () => {
  it('keeps roving focus working across the scrolling region and scrolls the focused item into view', async () => {
    render(
      <Shell>
        <Menu.Label>Pinned</Menu.Label>
        <Menu.ScrollArea mah={80} testID="area">
          {['Alpha', 'Beta', 'Gamma', 'Delta'].map((name) => <Menu.Item key={name}>{name}</Menu.Item>)}
        </Menu.ScrollArea>
        <Menu.Item>Footer</Menu.Item>
      </Shell>
    );
    await open();
    const item = (name: string) => screen.getByRole('menuitem', { name });
    expect(screen.getByTestId('area').contains(item('Gamma'))).toBe(true);
    expect(document.activeElement).toBe(item('Alpha'));

    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' });
    fireEvent.keyDown(document.activeElement!, { key: 'ArrowDown' });
    expect(document.activeElement).toBe(item('Gamma'));
    expect(scrollIntoView).toHaveBeenLastCalledWith({ block: 'nearest' });
    expect(scrollIntoView.mock.instances[scrollIntoView.mock.instances.length - 1]).toBe(item('Gamma'));

    fireEvent.keyDown(document.activeElement!, { key: 'End' });
    expect(document.activeElement).toBe(item('Footer'));
    fireEvent.keyDown(document.activeElement!, { key: 'g' });
    expect(document.activeElement).toBe(item('Gamma'));
  });
});
