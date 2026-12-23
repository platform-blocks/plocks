import React from 'react';
import { fireEvent, render, screen, within } from '@testing-library/react';

import { PlocksProvider } from '../../../core/theme/PlocksProvider';
import { Breadcrumbs } from '../Breadcrumbs';
import type { BreadcrumbsProps } from '../types';

function renderBreadcrumbs(props: Partial<BreadcrumbsProps> = {}) {
  return render(
    <PlocksProvider>
      <Breadcrumbs
        items={[
          { label: 'Home', href: '/' },
          { label: 'Products', onPress: props.items ? undefined : jest.fn() },
          { label: 'Desk' },
        ]}
        {...props}
      />
    </PlocksProvider>
  );
}

describe('Breadcrumbs (react-native-web DOM)', () => {
  it('renders a labelled navigation landmark containing a list', () => {
    renderBreadcrumbs();
    const nav = screen.getByRole('navigation', { name: 'Breadcrumb' });
    const list = within(nav).getByRole('list');
    expect(within(list).getAllByRole('listitem')).toHaveLength(3);
  });

  it('marks the last item aria-current="page" and makes the trail links', () => {
    renderBreadcrumbs();
    const current = screen.getByText('Desk').closest('[aria-current]');
    expect(current?.getAttribute('aria-current')).toBe('page');

    const home = screen.getByRole('link', { name: 'Home' });
    expect(home.getAttribute('href')).toBe('/');
    expect(screen.getByRole('link', { name: 'Products' })).toBeTruthy();
    expect(screen.queryByRole('link', { name: 'Desk' })).toBeNull();
  });

  it('hides separators from assistive technology', () => {
    renderBreadcrumbs({ separator: '>' });
    const separators = screen.getAllByText('>');
    expect(separators).toHaveLength(2);
    separators.forEach((sep) => expect(sep.closest('[aria-hidden="true"]')).not.toBeNull());
  });

  it('fires onPress for a trail item', () => {
    const onPress = jest.fn();
    render(
      <PlocksProvider>
        <Breadcrumbs items={[{ label: 'Home', onPress }, { label: 'Here' }]} />
      </PlocksProvider>
    );
    fireEvent.click(screen.getByRole('link', { name: 'Home' }));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('collapse: exposes a labelled overflow button and keeps the current page', () => {
    renderBreadcrumbs({ collapse: true });
    // jsdom has no layout, so nothing "fits": every link but the current page
    // sits behind the overflow trigger.
    expect(screen.getByRole('button', { name: 'Show hidden breadcrumbs' })).toBeTruthy();
    const current = screen.getAllByText('Desk').find((el) => !el.closest('[inert]'));
    expect(current?.closest('[aria-current]')?.getAttribute('aria-current')).toBe('page');
    expect(screen.queryByRole('link', { name: 'Home' })).toBeNull();
    // The measuring copy is inert: its links are out of the tab order.
    expect(screen.getAllByText('Home').every((el) => el.closest('[inert]'))).toBe(true);
    expect(within(screen.getByRole('navigation', { name: 'Breadcrumb' })).getByRole('list')).toBeTruthy();
  });
});
