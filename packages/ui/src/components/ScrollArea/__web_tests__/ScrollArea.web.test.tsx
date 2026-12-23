import React from 'react';
import { fireEvent, screen } from '@testing-library/react';
import { renderWithPlocks } from '../../../__web_tests__/renderWithPlocks';
import { ScrollArea } from '../ScrollArea';

test('keeps content in a scrollable viewport and forwards scroll events', () => {
  const onScroll = jest.fn();
  renderWithPlocks(<ScrollArea testID="scroll" h={100} onScroll={onScroll}><span>Top</span><span>Bottom</span></ScrollArea>);
  const viewport = screen.getByTestId('scroll');
  expect(viewport.textContent).toContain('Bottom');
  fireEvent.scroll(viewport);
  expect(onScroll).toHaveBeenCalledTimes(1);
});

describe('scrollFade', () => {
  const scrollTo = (viewport: HTMLElement, top: number) => {
    Object.defineProperties(viewport, {
      scrollTop: { configurable: true, value: top },
      scrollHeight: { configurable: true, value: 500 },
      offsetHeight: { configurable: true, value: 100 },
      scrollWidth: { configurable: true, value: 200 },
      offsetWidth: { configurable: true, value: 200 },
    });
    fireEvent.scroll(viewport);
  };
  const mask = (viewport: HTMLElement) =>
    viewport.style.getPropertyValue('mask-image') || viewport.style.getPropertyValue('-webkit-mask-image');

  test('masks only the edges with hidden content', async () => {
    renderWithPlocks(<ScrollArea testID="scroll" h={100} scrollFade scrollFadeSize={24}><span>Top</span></ScrollArea>);
    const viewport = screen.getByTestId('scroll');
    expect(mask(viewport)).toBe('');

    scrollTo(viewport, 0);
    expect(mask(viewport)).toContain('#000 0px');
    expect(mask(viewport)).toContain('calc(100% - 24px)');

    // react-native-web throttles scroll events by wall-clock time.
    await new Promise((resolve) => setTimeout(resolve, 40));
    scrollTo(viewport, 400);
    expect(mask(viewport)).toContain('transparent 0px, #000 24px');
    expect(mask(viewport)).not.toContain('calc(100% - 24px)');
  });

  test('does not mask without scrollFade', () => {
    renderWithPlocks(<ScrollArea testID="scroll" h={100}><span>Top</span></ScrollArea>);
    const viewport = screen.getByTestId('scroll');
    scrollTo(viewport, 100);
    expect(mask(viewport)).toBe('');
  });
});
