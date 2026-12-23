import React from 'react';
import { fireEvent, render } from '@testing-library/react-native';

import { Breadcrumbs } from '../Breadcrumbs';
import type { BreadcrumbsProps } from '../types';

const ITEMS = [
  { label: 'Home', onPress: jest.fn() },
  { label: 'Products', onPress: jest.fn() },
  { label: 'Electronics', onPress: jest.fn() },
  { label: 'Phones', onPress: jest.fn() },
  { label: 'Chargers' },
];

const layout = (node: any, width: number) =>
  fireEvent(node, 'layout', { nativeEvent: { layout: { x: 0, y: 0, width, height: 24 } } });

/** Feeds OverflowList the measurements a device would: container, each link, the overflow item. */
function measure(view: ReturnType<typeof render>, available: number, widths: number[], overflowWidth: number) {
  const measuring = view.UNSAFE_root.findAll(
    (node: any) => typeof node.type === 'string' && node.props.importantForAccessibility === 'no-hide-descendants'
  )[0];
  const cells = measuring.children as any[];
  let root = measuring.parent;
  while (root && !(typeof root.type === 'string' && root.props.onLayout)) root = root.parent;
  layout(root, available);
  widths.forEach((width, index) => layout(cells[index], width));
  layout(cells[widths.length], overflowWidth);
}

const renderTrail = (props: Partial<BreadcrumbsProps> = {}) =>
  render(<Breadcrumbs items={ITEMS} collapse {...props} />);

describe('Breadcrumbs collapse', () => {
  it('keeps every link when the trail fits', () => {
    const view = renderTrail();
    measure(view, 600, [60, 90, 100, 70, 80], 30);
    ITEMS.forEach((item) => expect(view.getByText(item.label)).toBeTruthy());
    expect(view.queryByLabelText('Show hidden breadcrumbs')).toBeNull();
  });

  it('moves the earliest links into a labelled overflow menu', () => {
    const view = renderTrail();
    // 30 (trigger) + 70 + 80 fits in 200; adding Electronics (100) does not.
    measure(view, 200, [60, 90, 100, 70, 80], 30);

    expect(view.queryByText('Home')).toBeNull();
    expect(view.queryByText('Products')).toBeNull();
    expect(view.queryByText('Electronics')).toBeNull();
    expect(view.getByText('Phones')).toBeTruthy();
    expect(view.getByText('Chargers')).toBeTruthy();

    fireEvent.press(view.getByLabelText('Show hidden breadcrumbs'));
    fireEvent.press(view.getByText('Products'));
    expect(ITEMS[1].onPress).toHaveBeenCalledTimes(1);
  });

  it('keeps the current page visible even when nothing fits', () => {
    const view = renderTrail();
    measure(view, 60, [60, 90, 100, 70, 80], 30);
    expect(view.getByText('Chargers')).toBeTruthy();
    expect(view.queryByText('Phones')).toBeNull();
    expect(view.getByLabelText('Show hidden breadcrumbs')).toBeTruthy();
  });

  it('keeps `minVisible` trailing links out of the menu', () => {
    const view = renderTrail({ collapse: { minVisible: 2 } });
    measure(view, 60, [60, 90, 100, 70, 80], 30);
    expect(view.getByText('Phones')).toBeTruthy();
    expect(view.getByText('Chargers')).toBeTruthy();
    expect(view.queryByText('Electronics')).toBeNull();
  });

  it('caps visible links at `maxItems` and takes a custom trigger label', () => {
    const view = renderTrail({ maxItems: 1, overflowLabel: 'More pages' });
    measure(view, 600, [60, 90, 100, 70, 80], 30);
    expect(view.getByText('Chargers')).toBeTruthy();
    expect(view.queryByText('Phones')).toBeNull();
    expect(view.getByLabelText('More pages')).toBeTruthy();
  });

  it('leaves `maxItems` alone without `collapse`', () => {
    const view = render(<Breadcrumbs items={ITEMS} maxItems={3} />);
    expect(view.getByText('Home')).toBeTruthy();
    expect(view.getByText('...')).toBeTruthy();
    expect(view.getByText('Chargers')).toBeTruthy();
    expect(view.queryByText('Phones')).toBeNull();
  });
});
