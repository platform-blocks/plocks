import React from 'react';
import { render } from '@testing-library/react-native';

import { FileSize } from '../FileSize';
import { formatBytes } from '../formatBytes';

describe('formatBytes', () => {
  it('formats decimal units by default', () => {
    expect(formatBytes(0)).toBe('0 B');
    expect(formatBytes(999)).toBe('999 B');
    expect(formatBytes(1000)).toBe('1 kB');
    expect(formatBytes(1450)).toBe('1.45 kB');
    expect(formatBytes(1_500_000)).toBe('1.5 MB');
    expect(formatBytes(2.5e9)).toBe('2.5 GB');
  });

  it('uses 1024 and IEC symbols when binary', () => {
    expect(formatBytes(1024, { binary: true })).toBe('1 KiB');
    expect(formatBytes(1000, { binary: true })).toBe('1,000 B');
    expect(formatBytes(1_048_576, { binary: true })).toBe('1 MiB');
    expect(formatBytes(1536, { binary: true })).toBe('1.5 KiB');
  });

  it('honours decimals and drops padding zeros', () => {
    expect(formatBytes(1234, { decimals: 0 })).toBe('1 kB');
    expect(formatBytes(1234, { decimals: 1 })).toBe('1.2 kB');
    expect(formatBytes(1234, { decimals: 3 })).toBe('1.234 kB');
    expect(formatBytes(1200, { decimals: 3 })).toBe('1.2 kB');
    // Out-of-range precision is clamped rather than throwing.
    expect(formatBytes(1234, { decimals: -3 })).toBe('1 kB');
    expect(formatBytes(1234, { decimals: Number.NaN })).toBe('1.23 kB');
  });

  it('promotes a value that rounds up to the next unit', () => {
    expect(formatBytes(999_999)).toBe('1 MB');
    expect(formatBytes(1023.999 * 1024, { binary: true })).toBe('1 MiB');
  });

  it('keeps the sign of negative values, but never renders negative zero', () => {
    expect(formatBytes(-1500)).toBe('-1.5 kB');
    expect(formatBytes(-0)).toBe('0 B');
    expect(formatBytes(-0.001)).toBe('0 B');
  });

  it('renders non-finite input as zero bytes', () => {
    expect(formatBytes(Number.NaN)).toBe('0 B');
    expect(formatBytes(Number.POSITIVE_INFINITY)).toBe('0 B');
    expect(formatBytes(Number.NEGATIVE_INFINITY)).toBe('0 B');
    expect(formatBytes(undefined as unknown as number)).toBe('0 B');
  });

  it('reaches yottabytes and stays there for anything larger', () => {
    expect(formatBytes(1e24)).toBe('1 YB');
    expect(formatBytes(2 ** 80, { binary: true })).toBe('1 YiB');
    expect(formatBytes(5e27)).toBe('5,000 YB');
    expect(formatBytes(1e21)).toBe('1 ZB');
  });

  it('spells units out, pluralised, with unitDisplay long', () => {
    expect(formatBytes(1, { unitDisplay: 'long' })).toBe('1 byte');
    expect(formatBytes(0, { unitDisplay: 'long' })).toBe('0 bytes');
    expect(formatBytes(1000, { unitDisplay: 'long' })).toBe('1 kilobyte');
    expect(formatBytes(1450, { unitDisplay: 'long' })).toBe('1.45 kilobytes');
    expect(formatBytes(2048, { unitDisplay: 'long', binary: true })).toBe('2 kibibytes');
  });

  it('formats the number part for a locale', () => {
    expect(formatBytes(1450, { locale: 'de-DE' })).toBe('1,45 kB');
  });

  describe('without usable Intl', () => {
    const original = Intl.NumberFormat;
    afterEach(() => {
      Intl.NumberFormat = original;
    });

    it('falls back to the default locale when the requested one throws', () => {
      Intl.NumberFormat = function (locale?: string | string[], options?: Intl.NumberFormatOptions) {
        if (locale === 'xx-broken') throw new RangeError('Incorrect locale information provided');
        return new original(locale, options);
      } as unknown as typeof Intl.NumberFormat;
      expect(formatBytes(1450, { locale: 'xx-broken' })).toBe('1.45 kB');
    });

    it('falls back to plain digits when Intl.NumberFormat is missing', () => {
      (Intl as { NumberFormat?: unknown }).NumberFormat = undefined;
      // A locale key no other test has cached.
      expect(formatBytes(1450, { locale: 'fr-CA', decimals: 1 })).toBe('1.5 kB');
      expect(formatBytes(2000, { locale: 'fr-CA', decimals: 1 })).toBe('2 kB');
      expect(formatBytes(-2500, { locale: 'fr-CA', decimals: 1 })).toBe('-2.5 kB');
    });
  });
});

describe('FileSize', () => {
  it('renders the formatted size', () => {
    const api = render(<FileSize value={1450} />);
    expect(api.getByText('1.45 kB')).toBeTruthy();
  });

  it('passes the format options through', () => {
    const api = render(<FileSize value={1536} binary decimals={1} unitDisplay="long" />);
    expect(api.getByText('1.5 kibibytes')).toBeTruthy();
  });

  it('accepts Text props', () => {
    const api = render(<FileSize value={10} testID="size" numberOfLines={1} fw="bold" />);
    const node = api.getByTestId('size');
    expect(node.props.numberOfLines).toBe(1);
    expect(node).toHaveStyle({ fontWeight: '700' });
  });

  it('updates when the value changes', () => {
    const api = render(<FileSize value={10} />);
    api.rerender(<FileSize value={10_000} />);
    expect(api.getByText('10 kB')).toBeTruthy();
  });
});
