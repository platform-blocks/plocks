import { renderHook, act } from '@testing-library/react';
import { useDeviceLocale } from '..';
it('reads a changed browser preference', () => {
  const languages = jest.spyOn(window.navigator, 'language', 'get').mockReturnValue('en-GB');
  try {
    const { result } = renderHook(useDeviceLocale);
    expect(result.current).toBe('en-GB');
    languages.mockReturnValue('fr-CA');
    act(() => {
      window.dispatchEvent(new Event('languagechange'));
    });
    expect(result.current).toBe('fr-CA');
  } finally {
    languages.mockRestore();
  }
});
