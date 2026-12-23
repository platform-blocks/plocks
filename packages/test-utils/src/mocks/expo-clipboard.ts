/**
 * expo-clipboard for tests: an in-memory clipboard behind `jest.fn()`s.
 * `setStringAsync('x')` then `getStringAsync()` resolves `'x'`.
 */
let content = '';

export const setStringAsync = jest.fn((text: string): Promise<boolean> => {
  content = String(text);
  return Promise.resolve(true);
});
export const getStringAsync = jest.fn((): Promise<string> => Promise.resolve(content));
export const hasStringAsync = jest.fn((): Promise<boolean> => Promise.resolve(content.length > 0));
/** The deprecated synchronous setter. */
export const setString = jest.fn((text: string): void => {
  content = String(text);
});
export const addClipboardListener = jest.fn(() => ({ remove: jest.fn() }));
export const removeClipboardListener = jest.fn();

/** Empties the in-memory clipboard. */
export function __resetClipboard(): void {
  content = '';
}
