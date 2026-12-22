import { act, renderHook } from '@testing-library/react-native';
import { AppState, NativeModules, type AppStateStatus } from 'react-native';
import { useDeviceLocale } from '..';
import { useActiveElement } from '../../useActiveElement';

it('reads the native locale again on resume and releases the listener', () => {
  const previous = NativeModules.SettingsManager;
  const remove = jest.fn();
  let listener: ((state: AppStateStatus) => void) | undefined;
  const spy = jest.spyOn(AppState, 'addEventListener').mockImplementation((_type, handler) => {
    listener = handler as (state: AppStateStatus) => void;
    return { remove };
  });
  try {
    NativeModules.SettingsManager = { settings: { AppleLocale: 'pt_BR' } };
    const view = renderHook(() => ({ locale: useDeviceLocale(), element: useActiveElement() }));
    expect(view.result.current).toEqual({ locale: 'pt-BR', element: null });
    NativeModules.SettingsManager.settings.AppleLocale = 'fr_CA';
    act(() => listener?.('active'));
    expect(view.result.current.locale).toBe('fr-CA');
    view.unmount();
    expect(remove).toHaveBeenCalled();
  } finally {
    NativeModules.SettingsManager = previous;
    spy.mockRestore();
  }
});
