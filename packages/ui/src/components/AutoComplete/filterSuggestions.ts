import type { AutoCompleteOption } from './types';

/** The built-in predicate matches either label or value, in source order. */
export function filterSuggestions(data: AutoCompleteOption[], query: string, maxSuggestions: number) {
  const needle = query.toLowerCase();
  // Positive fractional limits follow Array.slice's integer conversion.
  const limit = maxSuggestions > 0 ? Math.trunc(maxSuggestions) : Infinity;
  const matches: AutoCompleteOption[] = [];
  if (limit === 0) return matches;
  data.some(item => {
    if (item.label.toLowerCase().includes(needle) || item.value.toLowerCase().includes(needle)) {
      matches.push(item);
    }
    return matches.length === limit;
  });
  return matches;
}
