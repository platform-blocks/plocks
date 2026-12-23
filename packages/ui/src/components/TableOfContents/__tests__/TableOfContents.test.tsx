import React from 'react';
import { StyleSheet } from 'react-native';
import { fireEvent, render, screen } from '@testing-library/react-native';

import { TableOfContents } from '../TableOfContents';

describe('TableOfContents', () => {
  it('navigates initial headings and reports the selected section', () => {
    const onActiveChange = jest.fn();
    render(<TableOfContents initialData={[
      { id: 'intro', value: 'Intro', depth: 1 },
      { id: 'details', value: 'Details', depth: 2 },
    ]} onActiveChange={onActiveChange} />);
    fireEvent.press(screen.getByText('Details'));
    expect(onActiveChange).toHaveBeenLastCalledWith('details', expect.objectContaining({ id: 'details' }));
  });

  describe('variant="rail"', () => {
    const DATA = [
      { id: 'intro', value: 'Intro', depth: 1 },
      { id: 'details', value: 'Details', depth: 2 },
    ];
    const flat = (node: any) => StyleSheet.flatten(node.props.style) as Record<string, any>;
    const link = (name: string) => {
      let node: any = screen.getByText(name);
      while (node && node.props.role !== 'link') node = node.parent;
      return node;
    };

    it('draws one continuous rail on the leading edge and a colored bar on the active heading', () => {
      render(<TableOfContents initialData={DATA} variant="rail" color="#ff0000" />);
      const rail = flat(screen.getByTestId('toc-rail', { includeHiddenElements: true }));
      expect(rail).toMatchObject({ position: 'absolute', top: 0, bottom: 0, width: 1 });
      expect(rail.start).toBeDefined();
      expect(rail.left).toBeUndefined();

      // Inactive headings leave the rail showing through.
      expect(flat(link('Details')).borderStartColor).toBe('transparent');
      fireEvent.press(screen.getByText('Details'));
      const active = flat(link('Details'));
      expect(active.borderStartColor).toBe('#ff0000');
      expect(active.borderStartWidth).toBeGreaterThan(rail.width);
      expect(active.backgroundColor).not.toBe('transparent');
      expect(flat(link('Intro')).borderStartColor).toBe('transparent');
    });

    it('leaves the default variant as it was: per-item borders, no rail', () => {
      render(<TableOfContents initialData={DATA} />);
      expect(screen.queryByTestId('toc-rail', { includeHiddenElements: true })).toBeNull();
      const item = flat(link('Intro'));
      expect(item.borderStartWidth).toBe(2);
      expect(item.borderStartColor).not.toBe('transparent');
    });
  });
});

