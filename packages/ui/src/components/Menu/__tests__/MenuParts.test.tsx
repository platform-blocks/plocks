import React from 'react';
import { Pressable, ScrollView, StyleSheet, Text } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { Menu } from '../Menu';
import { announce } from '../../../core/accessibility/announce';
import { I18nProvider } from '../../../core/i18n/I18nContext';
import { __resetLayerStackForTests } from '../../../core/overlay/layerStack';

jest.mock('../../../core/accessibility/announce', () => ({ announce: jest.fn() }));
const mockAnnounce = announce as jest.Mock;

/** Inline menu (no OverlayProvider), opened. */
function openMenu(children: React.ReactNode, dropdownProps: Partial<React.ComponentProps<typeof Menu.Dropdown>> = {}) {
  const utils = render(
    <Menu>
      <Pressable testID="trigger"><Text>Open</Text></Pressable>
      <Menu.Dropdown {...dropdownProps}>{children}</Menu.Dropdown>
    </Menu>
  );
  fireEvent.press(screen.getByTestId('trigger'));
  return utils;
}

const scrollEvent = (y: number, content = 600, viewport = 200) => ({
  nativeEvent: {
    contentOffset: { x: 0, y },
    contentSize: { width: 200, height: content },
    layoutMeasurement: { width: 200, height: viewport },
  },
});

beforeEach(() => {
  __resetLayerStackForTests();
  mockAnnounce.mockClear();
});

describe('Menu.Item description', () => {
  it('renders the description under the label inside the item', () => {
    openMenu(<Menu.Item testID="item" description="Visible to everyone">Public</Menu.Item>);
    const item = screen.getByTestId('item');
    expect(item.props.role).toBe('menuitem');
    expect(screen.getByText('Public')).toBeTruthy();
    expect(screen.getByText('Visible to everyone')).toBeTruthy();
  });
});

describe('Menu.Empty', () => {
  it('is a status region and is announced when it appears in the open menu', () => {
    openMenu(<Menu.Empty testID="empty">No results</Menu.Empty>);
    const empty = screen.getByTestId('empty');
    expect(empty.props.role).toBe('status');
    expect(empty.props.accessibilityLiveRegion).toBe('polite');
    expect(screen.getByText('No results')).toBeTruthy();
    expect(mockAnnounce).toHaveBeenCalledWith('No results');
  });

  it('falls back to a loading message with the loader', () => {
    openMenu(<Menu.Empty testID="empty" loading />);
    expect(screen.getByTestId('empty').props['aria-busy']).toBe(true);
    expect(screen.getByText('Loading…')).toBeTruthy();
  });
});

describe('Menu.LoadMore', () => {
  it('loads on press without closing the menu, and not while loading', () => {
    const onLoadMore = jest.fn();
    const { rerender } = openMenu(<><Menu.Item>One</Menu.Item><Menu.LoadMore testID="more" onLoadMore={onLoadMore} /></>);
    fireEvent.press(screen.getByTestId('more'));
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    expect(screen.getByText('One')).toBeTruthy();

    rerender(
      <Menu>
        <Pressable testID="trigger"><Text>Open</Text></Pressable>
        <Menu.Dropdown><Menu.Item>One</Menu.Item><Menu.LoadMore testID="more" loading onLoadMore={onLoadMore} /></Menu.Dropdown>
      </Menu>
    );
    fireEvent.press(screen.getByTestId('more'));
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    const more = screen.getByTestId('more');
    expect(more.props['aria-busy'] ?? more.props.accessibilityState?.busy).toBe(true);
  });

  it('loads when the dropdown is scrolled to its end', () => {
    const onLoadMore = jest.fn();
    openMenu(<><Menu.Item>One</Menu.Item><Menu.LoadMore onLoadMore={onLoadMore} /></>);
    const scroll = screen.UNSAFE_getByType(ScrollView);
    fireEvent.scroll(scroll, scrollEvent(100));
    expect(onLoadMore).not.toHaveBeenCalled();
    fireEvent.scroll(scroll, scrollEvent(390));
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    // Staying at the end is not a new arrival.
    fireEvent.scroll(scroll, scrollEvent(400));
    expect(onLoadMore).toHaveBeenCalledTimes(1);
    // More rows arrive, pushing the end away; reaching it again loads again.
    fireEvent.scroll(scroll, scrollEvent(400, 1000));
    fireEvent.scroll(scroll, scrollEvent(800, 1000));
    expect(onLoadMore).toHaveBeenCalledTimes(2);
  });

  it('loads at once when the items do not fill the dropdown', () => {
    const onLoadMore = jest.fn();
    openMenu(<><Menu.Item>One</Menu.Item><Menu.LoadMore onLoadMore={onLoadMore} /></>);
    const scroll = screen.UNSAFE_getByType(ScrollView);
    act(() => {
      scroll.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 200, height: 300 } } });
      scroll.props.onContentSizeChange(200, 80);
    });
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });
});

describe('Menu.ScrollArea', () => {
  it('scrolls its items within mah and reports its own end to Menu.LoadMore', () => {
    const onLoadMore = jest.fn();
    openMenu(
      <Menu.ScrollArea testID="area" mah={120}>
        <Menu.Item>One</Menu.Item>
        <Menu.LoadMore onLoadMore={onLoadMore} />
      </Menu.ScrollArea>,
      { scrollable: false }
    );
    const area = screen.getByTestId('area');
    expect(StyleSheet.flatten(area.props.style).maxHeight).toBe(120);
    expect(area.props.keyboardShouldPersistTaps).toBe('handled');
    fireEvent.scroll(area, scrollEvent(400));
    expect(onLoadMore).toHaveBeenCalledTimes(1);
  });
});

describe('Menu parts i18n', () => {
  it('translates the built-in Load more and Loading labels; children still win', () => {
    const fr = { 'plocks.load_more': 'Charger plus', 'plocks.loading': 'Chargement…' };
    const ui = (loading: boolean, label?: string) => (
      <I18nProvider initial={{ locale: 'fr', resources: { fr: { translation: fr } } }}>
        <Menu>
          <Pressable testID="trigger"><Text>Open</Text></Pressable>
          <Menu.Dropdown>
            <Menu.LoadMore loading={loading}>{label}</Menu.LoadMore>
          </Menu.Dropdown>
        </Menu>
      </I18nProvider>
    );
    const view = render(ui(false));
    fireEvent.press(screen.getByTestId('trigger'));
    expect(screen.getByText('Charger plus')).toBeTruthy();
    view.rerender(ui(true));
    expect(screen.getByText('Chargement…')).toBeTruthy();
    view.rerender(ui(false, 'Encore'));
    expect(screen.getByText('Encore')).toBeTruthy();
    expect(screen.queryByText('Charger plus')).toBeNull();
  });
});
