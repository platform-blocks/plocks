import React from 'react';

import {
  advanceTimers,
  enableFakeTimers,
  findToast,
  fireEvent,
  queryToast,
  renderWithPlocks,
  restoreRealTimers,
  screen,
  settle,
  waitForToastToHide,
} from '@plocks/test-utils/native';
import { SaveToast } from '../__fixtures__/components';

const save = () => fireEvent.press(screen.getByRole('button', { name: 'Save' }));

describe('timers (native)', () => {
  afterEach(() => restoreRealTimers());

  it('advanceTimers refuses to run on real timers', async () => {
    await expect(advanceTimers(100)).rejects.toThrow('fake timers are not installed');
  });

  it('auto-hides a toast as the fake clock advances', async () => {
    enableFakeTimers();
    renderWithPlocks(<SaveToast autoHide={2000} />);
    save();
    await advanceTimers(250);
    expect(queryToast('Saved')).not.toBeNull();
    await advanceTimers(4000);
    expect(queryToast('Saved')).toBeNull();
  });

  it('auto-hides with animations running too', async () => {
    enableFakeTimers();
    renderWithPlocks(<SaveToast autoHide={1000} />, { reducedMotion: false });
    save();
    await settle();
    expect(queryToast('Saved')).not.toBeNull();
    const elapsed = await waitForToastToHide('Saved');
    expect(elapsed).toBeGreaterThanOrEqual(800);
    expect(elapsed).toBeLessThan(3000);
    expect(queryToast('Saved')).toBeNull();
  });

  it('waitForToastToHide gives up at its timeout', async () => {
    enableFakeTimers();
    renderWithPlocks(<SaveToast autoHide={0} />);
    save();
    await settle();
    await expect(waitForToastToHide('Saved', { timeout: 500 })).rejects.toThrow('still on screen after 500ms');
  });

  it('waits in real time when fake timers are off', async () => {
    renderWithPlocks(<SaveToast autoHide={300} />);
    save();
    await findToast('Saved');
    expect(await waitForToastToHide('Saved')).toBe(0);
    expect(queryToast('Saved')).toBeNull();
  });

  it('settle waits on real timers and advances fake ones', async () => {
    const real = jest.fn();
    setTimeout(real, 50);
    await settle(80);
    expect(real).toHaveBeenCalledTimes(1);

    enableFakeTimers();
    const fake = jest.fn();
    setTimeout(fake, 140);
    await settle();
    expect(fake).toHaveBeenCalledTimes(1);
  });

  it('restoreRealTimers runs what is pending and switches back', async () => {
    enableFakeTimers();
    const pending = jest.fn();
    setTimeout(pending, 10_000);
    await restoreRealTimers();
    expect(pending).toHaveBeenCalledTimes(1);
    expect(jest.isMockFunction(setTimeout)).toBe(false);
    expect(Object.prototype.hasOwnProperty.call(setTimeout, 'clock')).toBe(false);
  });
});
