import React from 'react';
import { act, fireEvent, render as rtlRender, screen } from '@testing-library/react';

import { __resetLayerStackForTests } from '../../../core/overlay/layerStack';
import { PlocksProvider } from '../../../core/theme/PlocksProvider';
import { Select } from '../Select';

const render = (ui: React.ReactElement) => rtlRender(<PlocksProvider>{ui}</PlocksProvider>);

// jsdom has no layout; give every element a box so the positioner can place the dropdown.
const originalRect = Element.prototype.getBoundingClientRect;
beforeAll(() => {
  Element.prototype.getBoundingClientRect = function getBoundingClientRect() {
    return { x: 20, y: 40, top: 40, left: 20, right: 320, bottom: 80, width: 300, height: 40, toJSON: () => ({}) } as DOMRect;
  };
});
afterAll(() => {
  Element.prototype.getBoundingClientRect = originalRect;
});
beforeEach(() => __resetLayerStackForTests());

const flush = async () => {
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 150));
  });
};

describe('Select styles API (react-native-web DOM)', () => {
  it('applies styles.dropdown to the floating surface and styles.frame to the trigger', async () => {
    render(
      <Select
        testID="select"
        label="Sport"
        options={[{ label: 'Soccer', value: 'soccer' }]}
        styles={{ dropdown: { borderStyle: 'dashed' }, frame: { borderStyle: 'dotted' } }}
      />
    );
    const combobox = screen.getByRole('combobox', { name: 'Sport' });
    expect(getComputedStyle(combobox).borderTopStyle).toBe('dotted');
    fireEvent.click(combobox);
    await flush();
    expect(getComputedStyle(screen.getByTestId('select-dropdown')).borderTopStyle).toBe('dashed');
  });
});
