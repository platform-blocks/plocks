import React from 'react';
import { Text } from 'react-native';
import { act, render, renderHook } from '@testing-library/react-native';

import { Accordion } from '../Accordion';
import type { AccordionProps } from '../types';
import { useAccordion, type AccordionController } from '../useAccordion';

const ITEMS = [
  { key: 'one', title: 'One', content: <Text>Panel one</Text> },
  { key: 'two', title: 'Two', content: <Text>Panel two</Text> },
  { key: 'three', title: 'Three', content: <Text>Panel three</Text>, disabled: true },
];

function setup(props: Partial<AccordionProps> = {}) {
  let controller!: AccordionController;
  const seen: AccordionController[] = [];
  function Harness(extra: Partial<AccordionProps>) {
    controller = useAccordion();
    seen.push(controller);
    return (
      <Accordion items={ITEMS} autoPersist={false} transitionDuration={0} controller={controller} {...props} {...extra} />
    );
  }
  const view = render(<Harness />);
  return { view, seen, Harness, get controller() { return controller; } };
}

describe('useAccordion', () => {
  it('returns one stable controller with stable methods', () => {
    const { view, seen, Harness } = setup();
    const first = seen[0];
    const methods = { ...first };
    view.rerender(<Harness variant="bordered" />);
    expect(seen[seen.length - 1]).toBe(first);
    expect({ ...seen[seen.length - 1] }).toEqual(methods);
  });

  it('is inert until an accordion mounts with it', () => {
    const { result } = renderHook(() => useAccordion());
    expect(() => result.current.expandAll()).not.toThrow();
    expect(result.current.getExpandedItems()).toEqual([]);
  });

  it('expands, collapses and toggles single items (multiple, uncontrolled)', () => {
    const onExpandedChange = jest.fn();
    const t = setup({ type: 'multiple', onExpandedChange });

    act(() => t.controller.expand('one'));
    expect(t.view.getByText('Panel one')).toBeTruthy();
    act(() => t.controller.expand('one'));
    expect(onExpandedChange).toHaveBeenCalledTimes(1);

    act(() => t.controller.toggle('two'));
    expect(t.controller.getExpandedItems()).toEqual(['one', 'two']);

    act(() => t.controller.collapse('one'));
    expect(t.view.queryByText('Panel one')).toBeNull();
    expect(t.controller.getExpandedItems()).toEqual(['two']);
    expect(onExpandedChange).toHaveBeenLastCalledWith(['two']);
  });

  it('expandAll opens every enabled item and collapseAll closes them (multiple)', () => {
    const t = setup({ type: 'multiple' });
    act(() => t.controller.expandAll());
    expect(t.controller.getExpandedItems()).toEqual(['one', 'two']);
    expect(t.view.queryByText('Panel three')).toBeNull();
    act(() => t.controller.collapseAll());
    expect(t.controller.getExpandedItems()).toEqual([]);
  });

  it('single mode: expandAll opens only the first item and expand swaps the open one', () => {
    const t = setup({ type: 'single' });
    act(() => t.controller.expandAll());
    expect(t.controller.getExpandedItems()).toEqual(['one']);
    act(() => t.controller.expand('two'));
    expect(t.controller.getExpandedItems()).toEqual(['two']);
    expect(t.view.queryByText('Panel one')).toBeNull();
  });

  it('ignores disabled and unknown keys, and honours disableCollapse', () => {
    const t = setup({ type: 'single', disableCollapse: true, defaultExpanded: ['one'] });
    act(() => t.controller.expand('three'));
    act(() => t.controller.expand('missing'));
    act(() => t.controller.collapse('one'));
    expect(t.controller.getExpandedItems()).toEqual(['one']);
  });

  it('controlled: reports through onExpandedChange and leaves state to the parent', () => {
    const onExpandedChange = jest.fn();
    const t = setup({ type: 'multiple', expanded: ['one'], onExpandedChange });
    act(() => t.controller.expandAll());
    expect(onExpandedChange).toHaveBeenLastCalledWith(['one', 'two']);
    // The parent did not update `expanded`, so nothing changed.
    expect(t.controller.getExpandedItems()).toEqual(['one']);
    expect(t.view.queryByText('Panel two')).toBeNull();

    act(() => t.controller.collapseAll());
    expect(onExpandedChange).toHaveBeenLastCalledWith([]);
  });

  it('detaches when the accordion unmounts', () => {
    const t = setup({ type: 'multiple', defaultExpanded: ['one'] });
    expect(t.controller.getExpandedItems()).toEqual(['one']);
    const controller = t.controller;
    t.view.unmount();
    expect(controller.getExpandedItems()).toEqual([]);
  });
});
