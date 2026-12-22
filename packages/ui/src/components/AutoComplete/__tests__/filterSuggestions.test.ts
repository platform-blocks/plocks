import { filterSuggestions } from '../filterSuggestions';

const data = [
  { label: 'One', value: 'NORTH' },
  { label: 'Elsewhere', value: '2' },
  { label: 'North three', value: '3' },
];

describe('local suggestions', () => {
  it('stops reading options once enough ordered matches have been found', () => {
    const unread = { get label(): string { throw new Error('Read beyond result limit'); }, value: '4' };
    expect(filterSuggestions([...data, unread], 'nOrTh', 2)).toEqual([data[0], data[2]]);
  });

  it('preserves slice limits, unlimited results, and late matches', () => {
    expect(filterSuggestions(data, '', 0.5)).toEqual([]);
    expect(filterSuggestions(data, '', 1.9)).toEqual([data[0]]);
    expect(filterSuggestions(data, '', 0)).toEqual(data);
    expect(filterSuggestions(data, 'three', 1)).toEqual([data[2]]);
    expect(filterSuggestions(data, 'unmatched', 1)).toEqual([]);
    const sparse = new Array<typeof data[number]>(4);
    sparse[3] = data[2];
    expect(filterSuggestions(sparse, 'three', 1)).toEqual([data[2]]);
  });
});
