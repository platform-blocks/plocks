import { createContext, useContext, useMemo } from 'react';

import type { ComponentTokenOverride } from './types';

/**
 * `theme.components` for the current subtree. Kept in its own context (and its
 * own module, with no imports from the rest of the theme) so the component
 * factory can read it without subscribing every component to the whole theme.
 */
export const ThemeComponentsContext = createContext<Record<string, ComponentTokenOverride> | null>(null);

/** The theme's per-component overrides, or `null` when the theme sets none. */
export function useThemeComponents(): Record<string, ComponentTokenOverride> | null {
  return useContext(ThemeComponentsContext);
}

/** Default props a theme entry carries (`defaultProps`, or the older `defaults` key). */
export function getThemeDefaultProps(
  entry: ComponentTokenOverride | undefined
): Record<string, unknown> | undefined {
  if (!entry) return undefined;
  return (entry.defaultProps ?? entry.defaults) as Record<string, unknown> | undefined;
}

/**
 * Layers props: `defaults` first, then each later source, skipping keys whose
 * value is `undefined` so an unset prop never erases a default.
 */
export function mergeDefinedProps<T extends object>(
  defaults: Partial<T> | undefined,
  ...sources: Array<Partial<T> | undefined>
): T {
  const out = { ...(defaults ?? {}) } as Record<string, unknown>;
  for (const source of sources) {
    if (!source) continue;
    const record = source as Record<string, unknown>;
    for (const key in record) {
      const value = record[key];
      if (value !== undefined) out[key] = value;
    }
  }
  return out as T;
}

/**
 * Resolves a component's props against the theme:
 * component defaults, then `theme.components[name].defaultProps`, then the
 * props passed at the call site. A prop passed as `undefined` does not override.
 *
 * Components built with `factory` get the theme layer automatically; use this
 * in components written without it (or in your own) so they can be configured
 * from the theme the same way.
 *
 * ```tsx
 * function Callout(props: CalloutProps) {
 *   const { tone, radius } = useProps('Callout', { tone: 'info', radius: 'md' }, props);
 *   // …
 * }
 *
 * createTheme({ components: { Callout: { defaultProps: { tone: 'warning' } } } });
 * ```
 */
export function useProps<Props extends object, Defaults extends Partial<Props> = Partial<Props>>(
  name: string,
  defaultProps: Defaults | undefined,
  props: Props
): Props & Required<Pick<Props, Extract<keyof Defaults, keyof Props>>> {
  const overrides = useContext(ThemeComponentsContext);
  const themeDefaults = getThemeDefaultProps(overrides?.[name]) as Partial<Props> | undefined;
  return useMemo(
    () => mergeDefinedProps<Props>(defaultProps, themeDefaults, props),
    [defaultProps, themeDefaults, props]
  ) as Props & Required<Pick<Props, Extract<keyof Defaults, keyof Props>>>;
}
