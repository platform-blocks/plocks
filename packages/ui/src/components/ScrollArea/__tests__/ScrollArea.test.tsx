import React from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { ScrollArea } from '../ScrollArea';

describe('ScrollArea', () => {
  it('applies named content spacing and forwards scroll behavior', () => {
    render(<ScrollArea testID="scroll" contentProps={{ p: 'lg', gap: 'sm' }} scrollEnabled={false}><Text>Item</Text></ScrollArea>);
    const scroll = screen.UNSAFE_getByType(ScrollView);
    const content = StyleSheet.flatten(scroll.props.contentContainerStyle);
    expect(content.paddingTop).toBeGreaterThan(0);
    expect(content.gap).toBeGreaterThan(0);
    expect(scroll.props.scrollEnabled).toBe(false);
    expect(screen.getByText('Item')).toBeTruthy();
  });

  describe('scrollFade', () => {
    // The overlays are decorative, so they are hidden from assistive tech (and from default queries).
    const hidden = { includeHiddenElements: true };
    const scrollEvent = (y: number, x = 0) => ({
      nativeEvent: {
        contentOffset: { x, y },
        contentSize: { width: 200, height: 500 },
        layoutMeasurement: { width: 200, height: 100 },
      },
    });
    const measure = () => {
      const scroll = screen.UNSAFE_getByType(ScrollView);
      act(() => {
        scroll.props.onLayout({ nativeEvent: { layout: { x: 0, y: 0, width: 200, height: 100 } } });
        scroll.props.onContentSizeChange(200, 500);
      });
      return scroll;
    };

    it('renders no overlays by default', () => {
      render(<ScrollArea testID="scroll"><Text>Item</Text></ScrollArea>);
      act(() => { screen.UNSAFE_getByType(ScrollView).props.onContentSizeChange?.(200, 500); });
      expect(screen.queryByTestId('scroll-fade-bottom', hidden)).toBeNull();
    });

    it('fades only the edges that hide content and follows the scroll position', () => {
      const onScroll = jest.fn();
      render(<ScrollArea testID="scroll" scrollFade onScroll={onScroll}><Text>Item</Text></ScrollArea>);
      const scroll = measure();
      expect(screen.queryByTestId('scroll-fade-top', hidden)).toBeNull();
      expect(screen.getByTestId('scroll-fade-bottom', hidden)).toBeTruthy();

      fireEvent.scroll(scroll, scrollEvent(120));
      expect(screen.getByTestId('scroll-fade-top', hidden)).toBeTruthy();
      expect(screen.getByTestId('scroll-fade-bottom', hidden)).toBeTruthy();
      expect(onScroll).toHaveBeenCalledTimes(1);

      fireEvent.scroll(scroll, scrollEvent(400));
      expect(screen.getByTestId('scroll-fade-top', hidden)).toBeTruthy();
      expect(screen.queryByTestId('scroll-fade-bottom', hidden)).toBeNull();
    });

    it('sizes the overlays from scrollFadeSize and never lets them take touches', () => {
      render(<ScrollArea testID="scroll" scrollFade scrollFadeSize={48} scrollFadeColor="#123456"><Text>Item</Text></ScrollArea>);
      measure();
      const overlay = screen.getByTestId('scroll-fade-bottom', hidden);
      expect(StyleSheet.flatten(overlay.props.style).height).toBe(48);
      expect(overlay.props.pointerEvents).toBe('none');
      expect(JSON.stringify(screen.toJSON())).toContain('#123456');
    });

    it('restricts the fade to one axis', () => {
      render(<ScrollArea testID="scroll" scrollFade="x"><Text>Item</Text></ScrollArea>);
      measure();
      expect(screen.queryByTestId('scroll-fade-bottom', hidden)).toBeNull();
    });

    it('still forwards the ref and scroll props to the ScrollView', () => {
      const ref = React.createRef<ScrollView>();
      render(<ScrollArea ref={ref} testID="scroll" scrollFade scrollEnabled={false}><Text>Item</Text></ScrollArea>);
      expect(ref.current).toBeTruthy();
      expect(screen.getByTestId('scroll').props.scrollEnabled).toBe(false);
    });
  });
});
