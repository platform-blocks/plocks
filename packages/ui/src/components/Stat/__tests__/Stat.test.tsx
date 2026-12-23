import React from 'react';
import { Text as RNText } from 'react-native';
import { render } from '@testing-library/react-native';

import { RollingNumber } from '../../RollingNumber';
import { Skeleton } from '../../Skeleton';
import { I18nProvider } from '../../../core/i18n/I18nContext';
import { Stat } from '../Stat';

describe('Stat', () => {
  it('renders label, formatted value and description', () => {
    const api = render(
      <Stat label="Revenue" value={1234.5} prefix="$" suffix=" USD" decimalScale={2} fixedDecimalScale thousandSeparator description="Last 30 days" />
    );
    expect(api.getByText('Revenue')).toBeTruthy();
    expect(api.getByText('$1,234.50 USD')).toBeTruthy();
    expect(api.getByText('Last 30 days')).toBeTruthy();
  });

  it('renders a string value as given, with prefix and suffix', () => {
    const api = render(<Stat label="Plan" value="Pro" suffix=" tier" thousandSeparator />);
    expect(api.getByText('Pro tier')).toBeTruthy();
  });

  it('announces the whole stat as one sentence', () => {
    const api = render(
      <Stat label="Revenue" value={1234} prefix="$" thousandSeparator diff={12} diffLabel="vs last month" />
    );
    expect(api.getByLabelText('Revenue: $1,234, up 12% vs last month')).toBeTruthy();
  });

  it('describes a negative and a zero diff', () => {
    const down = render(<Stat label="Sessions" value={90} diff={-3.456} />);
    expect(down.getByLabelText('Sessions: 90, down 3.46%')).toBeTruthy();
    expect(down.getByText('3.46%')).toBeTruthy();

    const flat = render(<Stat label="Sessions" value={90} diff={0} />);
    expect(flat.getByLabelText('Sessions: 90, 0%')).toBeTruthy();
  });

  it('lets accessibilityLabel replace the sentence', () => {
    const api = render(<Stat label="Revenue" value={10} accessibilityLabel="Ten dollars of revenue" />);
    expect(api.getByLabelText('Ten dollars of revenue')).toBeTruthy();
    expect(api.queryByLabelText('Revenue: 10')).toBeNull();
  });

  it('colors the diff by direction and flips it with invertDiff', () => {
    const colorOf = (ui: React.ReactElement) => {
      const api = render(ui);
      const text = api.getByText('5%');
      return (Array.isArray(text.props.style) ? Object.assign({}, ...text.props.style.flat(Infinity).filter(Boolean)) : text.props.style).color;
    };
    const up = colorOf(<Stat value={1} diff={5} />);
    const down = colorOf(<Stat value={1} diff={-5} />);
    expect(up).toBeTruthy();
    expect(up).not.toBe(down);
    expect(colorOf(<Stat value={1} diff={-5} invertDiff />)).toBe(up);
    expect(colorOf(<Stat value={1} diff={5} invertDiff />)).toBe(down);
  });

  it('formats the diff with diffFormat', () => {
    const diffFormat = jest.fn((diff: number) => `${diff > 0 ? '+' : ''}${diff} pts`);
    const api = render(<Stat label="NPS" value={61} diff={4} diffFormat={diffFormat} />);
    expect(diffFormat).toHaveBeenCalledWith(4);
    expect(api.getByText('+4 pts')).toBeTruthy();
    expect(api.getByLabelText('NPS: 61, up +4 pts')).toBeTruthy();
  });

  it('renders a numeric value through RollingNumber when animate is set', () => {
    const api = render(<Stat label="Users" value={42} animate />);
    expect(api.UNSAFE_getAllByType(RollingNumber)).toHaveLength(1);
    // Strings have no digits to roll.
    const text = render(<Stat label="Plan" value="Pro" animate />);
    expect(text.UNSAFE_queryAllByType(RollingNumber)).toHaveLength(0);
    expect(text.getByText('Pro')).toBeTruthy();
  });

  it('renders one skeleton per part while loading, and no content', () => {
    const api = render(<Stat loading label="Revenue" value={10} diff={2} description="Last 30 days" />);
    expect(api.UNSAFE_getAllByType(Skeleton)).toHaveLength(4);
    expect(api.queryByText('Revenue')).toBeNull();
    expect(api.queryByText('10')).toBeNull();

    const partial = render(<Stat loading label="Revenue" value={10} />);
    expect(partial.UNSAFE_getAllByType(Skeleton)).toHaveLength(2);
  });

  it('scales the value with size', () => {
    const fontSizeOf = (size: 'sm' | 'md' | 'lg') => {
      const api = render(<Stat value="9" size={size} />);
      const node = api.getByText('9');
      return Object.assign({}, ...[node.props.style].flat(Infinity).filter(Boolean)).fontSize as number;
    };
    expect(fontSizeOf('sm')).toBeLessThan(fontSizeOf('md'));
    expect(fontSizeOf('md')).toBeLessThan(fontSizeOf('lg'));
  });

  it('renders compound parts with the same formatting', () => {
    const api = render(
      <Stat>
        <Stat.Label>Rating</Stat.Label>
        <Stat.Value value={4.8} decimalScale={1} fixedDecimalScale />
        <Stat.Diff value={-2} label="this week" />
        <Stat.Description>Out of 5</Stat.Description>
      </Stat>
    );
    expect(api.getByText('Rating')).toBeTruthy();
    expect(api.getByText('4.8')).toBeTruthy();
    expect(api.getByLabelText('down 2% this week')).toBeTruthy();
    expect(api.getByText('Out of 5')).toBeTruthy();
  });

  it('passes loading down to compound parts', () => {
    const api = render(
      <Stat loading>
        <Stat.Label>Rating</Stat.Label>
        <Stat.Value value={4.8} />
      </Stat>
    );
    expect(api.UNSAFE_getAllByType(Skeleton)).toHaveLength(2);
    expect(api.queryByText('Rating')).toBeNull();
  });

  it('renders custom Stat.Value children and the icon', () => {
    const api = render(
      <Stat label="Status" icon={<RNText>ICON</RNText>}>
        <Stat.Value>Healthy</Stat.Value>
      </Stat>
    );
    expect(api.getByText('ICON')).toBeTruthy();
    expect(api.getByText('Healthy')).toBeTruthy();
  });
});

it('translates the direction of the spoken trend', () => {
  const es = { 'plocks.trend_up': 'sube {{value}}', 'plocks.trend_down': 'baja {{value}}' };
  const api = render(
    <I18nProvider initial={{ locale: 'es', resources: { es: { translation: es } } }}>
      <Stat label="Ingresos" value={10} diff={12} />
      <Stat.Diff value={-2} />
    </I18nProvider>
  );
  expect(api.getByLabelText('Ingresos: 10, sube 12%')).toBeTruthy();
  expect(api.getByLabelText('baja 2%')).toBeTruthy();
});
