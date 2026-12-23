import React from 'react';
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { __resetLayerStackForTests } from '../../../core/overlay/layerStack';
import { PlocksProvider } from '../../../core/theme/PlocksProvider';
import { Tour } from '../Tour';
import { useTour } from '../useTour';
import type { TourProps, TourStep } from '../types';

const steps: TourStep[] = [
  { id: 'one', title: 'First step', content: 'One' },
  { id: 'two', title: 'Second step', content: 'Two' },
  { id: 'three', title: 'Third step', content: 'Three' },
];

function Harness(props: Partial<TourProps> & { tourSteps?: TourStep[] }) {
  const { tourSteps = steps, ...rest } = props;
  const tour = useTour({ steps: tourSteps, onSkip: rest.onSkip, onFinish: rest.onFinish, onClose: rest.onClose });
  return (
    <PlocksProvider>
      <button onClick={() => tour.start(0)}>open tour</button>
      <button id="plain-target">plain target</button>
      <Tour.Target id="registered"><span>registered target</span></Tour.Target>
      <Tour {...rest} controller={tour} />
    </PlocksProvider>
  );
}

const open = async () => {
  const opener = screen.getByText('open tour');
  opener.focus();
  fireEvent.click(opener);
  const dialog = await screen.findByRole('dialog');
  await waitFor(() => expect(dialog.contains(document.activeElement)).toBe(true));
  return { opener, dialog };
};

const pressKey = (key: string, init: KeyboardEventInit = {}) => {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
  act(() => {
    (document.activeElement ?? document.body).dispatchEvent(event);
  });
  return event;
};

beforeEach(() => __resetLayerStackForTests());

describe('Tour (web)', () => {
  it('is a modal dialog labelled by the step title', async () => {
    render(<Harness />);
    const { dialog } = await open();
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(screen.getByRole('dialog', { name: 'First step' })).toBe(dialog);
    expect(screen.getByText('1 of 3')).toBeTruthy();
  });

  it('moves focus to the primary button on open and restores it on close', async () => {
    render(<Harness />);
    const { opener } = await open();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'Next' }));
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(document.activeElement).toBe(opener);
  });

  it('closes on Escape with its own reason, which is not a skip', async () => {
    const onSkip = jest.fn();
    const onClose = jest.fn();
    render(<Harness onSkip={onSkip} onClose={onClose} />);
    const { opener } = await open();
    pressKey('Escape');
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledWith('escape-key', steps[0], 0);
    expect(onSkip).not.toHaveBeenCalled();
    expect(document.activeElement).toBe(opener);
  });

  it('tells the close button, the scrim and Skip apart', async () => {
    const onSkip = jest.fn();
    const onClose = jest.fn();
    render(<Harness onSkip={onSkip} onClose={onClose} closeOnScrimPress />);
    await open();
    fireEvent.click(screen.getByRole('button', { name: 'Close' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(onClose).toHaveBeenLastCalledWith('close-button', steps[0], 0);

    await open();
    fireEvent.click(screen.getByTestId('tour-blocker-all'));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(onClose).toHaveBeenLastCalledWith('backdrop-press', steps[0], 0);
    expect(onSkip).not.toHaveBeenCalled();

    await open();
    fireEvent.click(screen.getByRole('button', { name: 'Skip' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(onClose).toHaveBeenLastCalledWith('skip', steps[0], 0);
    expect(onSkip).toHaveBeenCalledTimes(1);
    expect(onClose).toHaveBeenCalledTimes(3);
  });

  it('ignores Escape when closeOnEscape is false', async () => {
    render(<Harness closeOnEscape={false} />);
    await open();
    pressKey('Escape');
    expect(screen.getByRole('dialog')).toBeTruthy();
  });

  it('navigates with the arrow keys and keeps focus inside the card', async () => {
    const onFinish = jest.fn();
    render(<Harness onFinish={onFinish} />);
    const { dialog } = await open();
    pressKey('ArrowRight');
    expect(screen.getByRole('dialog', { name: 'Second step' })).toBeTruthy();
    pressKey('ArrowRight');
    expect(screen.getByRole('dialog', { name: 'Third step' })).toBeTruthy();
    // The last step does not finish from the keyboard arrows.
    pressKey('ArrowRight');
    expect(onFinish).not.toHaveBeenCalled();
    pressKey('ArrowLeft');
    expect(screen.getByRole('dialog', { name: 'Second step' })).toBeTruthy();
    expect(dialog.contains(document.activeElement)).toBe(true);
  });

  it('leaves the arrow keys alone when keyboard navigation is off', async () => {
    render(<Harness withKeyboardNavigation={false} />);
    await open();
    pressKey('ArrowRight');
    expect(screen.getByRole('dialog', { name: 'First step' })).toBeTruthy();
  });

  it('traps Tab inside the card', async () => {
    render(<Harness />);
    const { dialog } = await open();
    const buttons = Array.from(dialog.querySelectorAll<HTMLElement>('[role="button"], button'));
    const last = buttons[buttons.length - 1];
    last.focus();
    pressKey('Tab');
    expect(dialog.contains(document.activeElement)).toBe(true);
    expect(document.activeElement).not.toBe(last);
    pressKey('Tab', { shiftKey: true });
    expect(document.activeElement).toBe(last);
  });

  it('finishes from the last step button', async () => {
    const onFinish = jest.fn();
    render(<Harness onFinish={onFinish} tourSteps={[steps[0]]} />);
    await open();
    fireEvent.click(screen.getByRole('button', { name: 'Finish' }));
    expect(onFinish).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('highlights a CSS selector target and blocks presses on it', async () => {
    const rect = { left: 100, top: 200, width: 120, height: 40, right: 220, bottom: 240, x: 100, y: 200, toJSON: () => ({}) };
    render(<Harness spotlightPadding={0} tourSteps={[{ id: 'sel', title: 'Selector', content: 'By selector', target: '#plain-target' }]} />);
    jest.spyOn(document.getElementById('plain-target') as HTMLElement, 'getBoundingClientRect').mockReturnValue(rect as DOMRect);
    await open();
    const spotlight = await screen.findByTestId('tour-spotlight');
    await waitFor(() => expect(spotlight.style.width).toBe('120px'));
    expect(spotlight.style.left).toBe('100px');
    expect(spotlight.style.top).toBe('200px');
    const blocker = screen.getByTestId('tour-blocker-target');
    expect(blocker.style.left).toBe('100px');
    expect(blocker.style.height).toBe('40px');
  });

  it('follows a scrolled target on the next frame', async () => {
    const box = (top: number) => ({ left: 100, top, width: 120, height: 40, right: 220, bottom: top + 40, x: 100, y: top, toJSON: () => ({}) }) as DOMRect;
    render(<Harness spotlightPadding={0} tourSteps={[{ id: 'sel', title: 'Selector', content: 'By selector', target: '#plain-target', scrollIntoView: false }]} />);
    const measure = jest.spyOn(document.getElementById('plain-target') as HTMLElement, 'getBoundingClientRect').mockReturnValue(box(200));
    await open();
    const spotlight = await screen.findByTestId('tour-spotlight');
    await waitFor(() => expect(spotlight.style.top).toBe('200px'));

    measure.mockReturnValue(box(140));
    act(() => { window.dispatchEvent(new Event('scroll')); });
    // One frame to measure, one turn of the event loop for the result: no timer to wait out.
    await act(async () => {
      await new Promise<void>((resolve) => requestAnimationFrame(() => resolve()));
      await new Promise<void>((resolve) => setTimeout(resolve, 0));
    });
    expect(screen.getByTestId('tour-blocker-target').style.top).toBe('140px');
    expect(spotlight.style.top).toBe('140px');
  });

  it('keeps two tours with the same target id apart', async () => {
    const rects: Record<string, number> = { 'target-a': 100, 'target-b': 300 };
    function Two() {
      const a = useTour({ steps: [{ id: 'a', title: 'Tour A', content: 'A', target: 'action' }] });
      const b = useTour({ steps: [{ id: 'b', title: 'Tour B', content: 'B', target: 'action' }] });
      return (
        <PlocksProvider>
          <button onClick={() => a.start(0)}>open a</button>
          <button onClick={() => b.start(0)}>open b</button>
          <Tour controller={a} spotlightPadding={0}>
            <Tour.Target id="action" testID="target-a"><span>a</span></Tour.Target>
          </Tour>
          <Tour.Target id="action" tour={b} testID="target-b"><span>b</span></Tour.Target>
          <Tour controller={b} spotlightPadding={0} />
        </PlocksProvider>
      );
    }
    render(<Two />);
    for (const id of Object.keys(rects)) {
      const top = rects[id];
      jest.spyOn(screen.getByTestId(id), 'getBoundingClientRect').mockReturnValue({ left: 10, top, width: 50, height: 20, right: 60, bottom: top + 20, x: 10, y: top, toJSON: () => ({}) } as DOMRect);
    }
    fireEvent.click(screen.getByText('open a'));
    await screen.findByRole('dialog', { name: 'Tour A' });
    await waitFor(() => expect(screen.getByTestId('tour-blocker-target').style.top).toBe('100px'));
    fireEvent.click(screen.getByRole('button', { name: 'Finish' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

    fireEvent.click(screen.getByText('open b'));
    await screen.findByRole('dialog', { name: 'Tour B' });
    await waitFor(() => expect(screen.getByTestId('tour-blocker-target').style.top).toBe('300px'));
  });

  it('resolves a function target and lets presses through with allowTargetInteraction', async () => {
    const rect = { left: 10, top: 20, width: 50, height: 30, right: 60, bottom: 50, x: 10, y: 20, toJSON: () => ({}) };
    const target = () => document.getElementById('plain-target');
    render(<Harness tourSteps={[{ id: 'fn', title: 'Function', content: 'By function', target, allowTargetInteraction: true }]} />);
    jest.spyOn(target() as HTMLElement, 'getBoundingClientRect').mockReturnValue(rect as DOMRect);
    await open();
    await screen.findByTestId('tour-spotlight');
    expect(screen.queryByTestId('tour-blocker-target')).toBeNull();
    expect(screen.getByTestId('tour-blocker-top')).toBeTruthy();
  });

  it('centers the card and reports a target that is not in the document', async () => {
    const onTargetMissing = jest.fn();
    const missing: TourStep[] = [{ id: 'gone', title: 'Gone', content: 'Nowhere', target: '#does-not-exist' }];
    render(<Harness tourSteps={missing} targetTimeout={30} onTargetMissing={onTargetMissing} />);
    await open();
    await waitFor(() => expect(onTargetMissing).toHaveBeenCalledWith(missing[0], 0));
    expect(screen.queryByTestId('tour-spotlight')).toBeNull();
    expect(screen.getByTestId('tour-card').style.opacity).toBe('1');
  });
});
