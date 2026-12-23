import React from 'react';
import { ScrollView, StyleSheet, Text } from 'react-native';
import { render, screen } from '@testing-library/react-native';

import { OverlayProvider } from '../../../core/providers/OverlayProvider';
import { AutoComplete } from '../AutoComplete';
import type { AutoCompleteProps } from '../types';

const data = ['Apple', 'Banana', 'Cherry', 'Date'].map((label) => ({ label, value: label.toLowerCase() }));

const renderField = (props: Partial<AutoCompleteProps> = {}) =>
  render(
    <OverlayProvider>
      <AutoComplete
        label="Fruit"
        data={data}
        multiSelect
        selectedValues={data}
        useModal={false}
        testID="ac"
        {...props}
      />
    </OverlayProvider>
  );

/** The row holding the chips and the input: the input's nearest ancestor laid out as a row. */
const selectionAreaStyle = () => {
  let node = screen.getByTestId('ac').parent;
  while (node) {
    const flat = StyleSheet.flatten(node.props?.style);
    if (flat?.flexDirection === 'row' && flat.flexWrap) return flat;
    node = node.parent;
  }
  throw new Error('selection area not found');
};

describe('AutoComplete maxDisplayedValues', () => {
  it('shows every selected value by default', () => {
    renderField();
    data.forEach((item) => expect(screen.getByText(item.label)).toBeTruthy());
    expect(screen.queryByText(/^\+\d+$/)).toBeNull();
  });

  it('shows the first values and a "+N" counter for the rest', () => {
    renderField({ maxDisplayedValues: 2 });
    expect(screen.getByText('Apple')).toBeTruthy();
    expect(screen.getByText('Banana')).toBeTruthy();
    expect(screen.queryByText('Cherry')).toBeNull();
    expect(screen.queryByText('Date')).toBeNull();
    expect(screen.getByText('+2')).toBeTruthy();
  });

  it('adds no counter when the selection fits the limit', () => {
    renderField({ maxDisplayedValues: 4 });
    expect(screen.getByText('Date')).toBeTruthy();
    expect(screen.queryByText(/^\+\d+$/)).toBeNull();
  });

  it('renders maxDisplayedValuesContent in place of the counter', () => {
    renderField({ maxDisplayedValues: 1, maxDisplayedValuesContent: <Text>and more</Text> });
    expect(screen.getByText('and more')).toBeTruthy();
    expect(screen.queryByText('+3')).toBeNull();
  });

  it('applies to custom renderers too', () => {
    renderField({
      maxDisplayedValues: 1,
      renderSelectedValue: (item) => <Text>{`tag:${item.label}`}</Text>,
    });
    expect(screen.getByText('tag:Apple')).toBeTruthy();
    expect(screen.queryByText('tag:Banana')).toBeNull();
    expect(screen.getByText('+3')).toBeTruthy();
  });
});

describe('AutoComplete wrapPills', () => {
  it('wraps selected values by default, with no scroller', () => {
    renderField();
    expect(selectionAreaStyle().flexWrap).toBe('wrap');
    expect(screen.queryByTestId('ac-pills-input')).toBeNull();
  });

  it('keeps them on one horizontally scrolling line when false', () => {
    renderField({ wrapPills: false, maxDisplayedValues: 3 });
    expect(selectionAreaStyle().flexWrap).toBe('nowrap');

    const scroller = screen.UNSAFE_getAllByType(ScrollView).find((node) => node.props.testID === 'ac-pills-input');
    expect(scroller?.props.horizontal).toBe(true);
    expect(StyleSheet.flatten(scroller?.props.style).flexShrink).toBe(1);
    // Values and the counter live inside the scroller; the input stays outside it.
    expect(scroller?.findAllByProps({ testID: 'ac' })).toHaveLength(0);
    expect(screen.getByText('Cherry')).toBeTruthy();
    expect(screen.getByText('+1')).toBeTruthy();
  });

  it('renders no scroller for an empty selection', () => {
    renderField({ wrapPills: false, selectedValues: [] });
    expect(screen.queryByTestId('ac-pills-input')).toBeNull();
  });
});
