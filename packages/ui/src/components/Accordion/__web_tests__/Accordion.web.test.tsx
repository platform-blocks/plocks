import React from 'react';
import { Text } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react';

import { PlocksProvider } from '../../../core/theme/PlocksProvider';
import { Accordion } from '../Accordion';
import { useAccordion } from '../useAccordion';

const ITEMS = [
  { key: 'one', title: 'Shipping', content: <Text>Ships in 2 days</Text> },
  { key: 'two', title: 'Returns', content: <Text>30-day returns</Text> },
  { key: 'three', title: 'Warranty', content: <Text>1 year</Text>, disabled: true },
];

describe('Accordion (react-native-web DOM)', () => {
  it('headers are buttons wired to labelled regions via aria-expanded / aria-controls', () => {
    render(
      <PlocksProvider>
        <Accordion items={ITEMS} autoPersist={false} transitionDuration={0} />
      </PlocksProvider>
    );
    const header = screen.getByRole('button', { name: 'Shipping' });
    expect(header.getAttribute('aria-expanded')).toBe('false');
    const panel = document.getElementById(header.getAttribute('aria-controls')!);
    expect(panel?.getAttribute('role')).toBe('region');
    expect(panel?.getAttribute('aria-labelledby')).toBe(header.id);

    fireEvent.click(header);
    expect(screen.getByRole('button', { name: 'Shipping' }).getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('region', { name: 'Shipping' }).textContent).toContain('Ships in 2 days');
  });

  it('disableCollapse keeps the open item expanded when its header is pressed', () => {
    render(
      <PlocksProvider>
        <Accordion items={ITEMS} disableCollapse defaultExpanded={['one']} autoPersist={false} transitionDuration={0} />
      </PlocksProvider>
    );
    const header = screen.getByRole('button', { name: 'Shipping' });
    expect(header.getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(header);
    expect(screen.getByRole('button', { name: 'Shipping' }).getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('region', { name: 'Shipping' }).textContent).toContain('Ships in 2 days');

    fireEvent.click(screen.getByRole('button', { name: 'Returns' }));
    expect(screen.getByRole('button', { name: 'Shipping' }).getAttribute('aria-expanded')).toBe('false');
    expect(screen.getByRole('button', { name: 'Returns' }).getAttribute('aria-expanded')).toBe('true');
  });

  it('marks disabled headers aria-disabled and ignores presses', () => {
    const onExpandedChange = jest.fn();
    render(
      <PlocksProvider>
        <Accordion items={ITEMS} autoPersist={false} onExpandedChange={onExpandedChange} />
      </PlocksProvider>
    );
    const warranty = screen.getByRole('button', { name: 'Warranty' });
    expect(warranty.getAttribute('aria-disabled')).toBe('true');
    fireEvent.click(warranty);
    expect(onExpandedChange).not.toHaveBeenCalled();
  });

  it('a useAccordion controller drives aria-expanded', () => {
    let controller!: ReturnType<typeof useAccordion>;
    function Harness() {
      controller = useAccordion();
      return <Accordion type="multiple" items={ITEMS} autoPersist={false} transitionDuration={0} controller={controller} />;
    }
    render(
      <PlocksProvider>
        <Harness />
      </PlocksProvider>
    );
    act(() => controller.expandAll());
    expect(screen.getByRole('button', { name: 'Shipping' }).getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('button', { name: 'Returns' }).getAttribute('aria-expanded')).toBe('true');
    act(() => controller.collapse('one'));
    expect(screen.getByRole('button', { name: 'Shipping' }).getAttribute('aria-expanded')).toBe('false');
    expect(controller.getExpandedItems()).toEqual(['two']);
  });
});
