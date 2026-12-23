import React from 'react';
import { renderHook } from '@testing-library/react-native';

import { useSlotStyles } from '../slotStyles';
import { ThemeScope } from '../ThemeProvider';

type Slot = 'root' | 'label';

const themed = (styles: unknown) =>
  function Wrapper({ children }: { children: React.ReactNode }) {
    return <ThemeScope theme={{ components: { Thing: { styles } as never } }}>{children}</ThemeScope>;
  };

describe('useSlotStyles', () => {
  it('returns a stable empty object when nothing is set', () => {
    const { result, rerender } = renderHook(() => useSlotStyles<Slot>('Thing', undefined));
    const first = result.current;
    expect(first).toEqual({});
    rerender({});
    expect(result.current).toBe(first);
  });

  it('passes instance styles through', () => {
    const styles = { root: { padding: 4 } };
    const { result } = renderHook(() => useSlotStyles<Slot>('Thing', styles));
    expect(result.current).toBe(styles);
  });

  it('reads theme styles and layers instance styles over them', () => {
    const { result } = renderHook(
      () => useSlotStyles<Slot>('Thing', { root: { padding: 8 } }),
      { wrapper: themed({ root: { padding: 2, margin: 1 }, label: { fontSize: 20 } }) }
    );
    expect(result.current.root).toEqual([{ padding: 2, margin: 1 }, { padding: 8 }]);
    expect(result.current.label).toEqual({ fontSize: 20 });
  });

  it('calls style functions with the theme and props', () => {
    const { result } = renderHook(
      () =>
        useSlotStyles<Slot, { active: boolean }>(
          'Thing',
          (theme, props) => ({ label: { opacity: props.active ? 1 : 0.5, color: theme.text.primary } }),
          { active: false }
        ),
      { wrapper: themed((_theme: unknown, props: { active: boolean }) => ({ root: { borderWidth: props.active ? 2 : 1 } })) }
    );
    expect(result.current.root).toEqual({ borderWidth: 1 });
    expect(result.current.label).toMatchObject({ opacity: 0.5 });
  });
});
