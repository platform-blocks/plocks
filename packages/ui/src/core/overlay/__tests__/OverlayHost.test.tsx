import React from 'react';
import { render } from '@testing-library/react-native';
import { View } from 'react-native';

import {
  OverlayHost,
  __resetOverlayHostsForTests,
  getTopOverlayHost,
  isOverlayHostOpen,
  registerOverlayHost,
  subscribeOverlayHosts,
} from '../OverlayHost';
import { __resetLayerStackForTests, registerLayer } from '../layerStack';
import type { LayerBehavior } from '../layerStack';
import { useOptionalOverlayApi } from '../../providers/OverlayProvider';
import type { OverlayApiValue } from '../../providers/OverlayProvider';

const behavior = (): LayerBehavior => ({
  closeOnEscape: true,
  closeOnBack: true,
  closeOnOutsidePress: false,
  modal: true,
  trapFocus: false,
  getContainer: () => null,
});

const fakeApi = (): OverlayApiValue => ({
  openOverlay: jest.fn(() => 'id'),
  closeOverlay: jest.fn(),
  closeAllOverlays: jest.fn(),
  updateOverlay: jest.fn(),
});

beforeEach(() => {
  __resetLayerStackForTests();
  __resetOverlayHostsForTests();
});

describe('open modal overlay hosts', () => {
  it('has no top host until one registers', () => {
    expect(getTopOverlayHost()).toBeNull();
  });

  it('returns the host whose layer is highest in the layer stack, whatever the registration order', () => {
    const lower = fakeApi();
    const upper = fakeApi();
    registerLayer('lower', null, behavior);
    registerLayer('upper', null, behavior);
    // Registered top-first, as nested modals mounting in one commit do.
    registerOverlayHost(upper, 'upper');
    registerOverlayHost(lower, 'lower');
    expect(getTopOverlayHost()).toBe(upper);
  });

  it('follows the layer stack as layers close, and skips hosts whose layer is not open', () => {
    const lower = fakeApi();
    const upper = fakeApi();
    registerLayer('lower', null, behavior);
    const closeUpper = registerLayer('upper', null, behavior);
    registerOverlayHost(lower, 'lower');
    registerOverlayHost(upper, 'upper');
    expect(getTopOverlayHost()).toBe(upper);

    closeUpper();
    expect(getTopOverlayHost()).toBe(lower);

    registerOverlayHost(fakeApi(), 'never-opened');
    expect(getTopOverlayHost()).toBe(lower);
  });

  it('unregisters, and tells subscribers', () => {
    const api = fakeApi();
    const listener = jest.fn();
    const unsubscribe = subscribeOverlayHosts(listener);
    registerLayer('layer', null, behavior);
    const unregister = registerOverlayHost(api, 'layer');
    expect(isOverlayHostOpen(api)).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);

    unregister();
    unregister();
    expect(isOverlayHostOpen(api)).toBe(false);
    expect(getTopOverlayHost()).toBeNull();
    expect(listener).toHaveBeenCalledTimes(2);
    unsubscribe();
  });

  it('OverlayHost registers its own provider only when given a layerId', () => {
    let inner: OverlayApiValue | null = null;
    function Probe() {
      inner = useOptionalOverlayApi();
      return <View />;
    }
    registerLayer('dialog', null, behavior);

    const anonymous = render(<OverlayHost><Probe /></OverlayHost>);
    expect(getTopOverlayHost()).toBeNull();
    anonymous.unmount();

    const named = render(<OverlayHost layerId="dialog"><Probe /></OverlayHost>);
    expect(inner).not.toBeNull();
    expect(getTopOverlayHost()).toBe(inner);
    named.unmount();
    expect(getTopOverlayHost()).toBeNull();
  });
});
