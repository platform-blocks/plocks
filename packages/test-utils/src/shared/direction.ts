/**
 * The direction of the last `renderWithPlocks`, so pointer helpers
 * (`dragSlider`) know which way a horizontal track runs.
 */
const KEY = '__PLOCKS_TEST_UTILS_DIRECTION__';
type Direction = 'ltr' | 'rtl';

export const sharedDirection = {
  get(): Direction {
    return ((globalThis as unknown as Record<string, Direction | undefined>)[KEY]) ?? 'ltr';
  },
  set(direction: Direction): void {
    (globalThis as unknown as Record<string, Direction>)[KEY] = direction;
  },
};
