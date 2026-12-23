import { useContext, useMemo } from 'react';
import type { ImageStyle, StyleProp, TextStyle, ViewStyle } from 'react-native';

import { ThemeComponentsContext } from './componentOverrides';
import { useTheme } from './ThemeProvider';
import type { PlocksTheme } from './types';

/** A style for one named part of a component. */
export type SlotStyle = StyleProp<ViewStyle | TextStyle | ImageStyle>;

/** Styles keyed by a component's part names. */
export type SlotStyles<Slot extends string> = Partial<Record<Slot, SlotStyle>>;

/**
 * The `styles` prop: an object of styles per part, or a function of the theme
 * and the component's resolved props that returns one.
 *
 * ```tsx
 * <Button styles={{ root: { borderWidth: 2 }, label: { letterSpacing: 1 } }} />
 * <Button styles={(theme, props) => ({ label: { color: props.disabled ? theme.text.muted : undefined } })} />
 * ```
 */
export type StylesProp<Slot extends string, Props = Record<string, unknown>> =
  | SlotStyles<Slot>
  | ((theme: PlocksTheme, props: Props) => SlotStyles<Slot>);

/** Props mixed into a component that exposes named parts. */
export interface StylesApiProps<Slot extends string, Props = Record<string, unknown>> {
  /**
   * Style overrides for the component's named parts. Applied after the
   * component's own styles, and after `theme.components[name].styles`.
   */
  styles?: StylesProp<Slot, Props>;
}

const EMPTY: SlotStyles<string> = Object.freeze({});

function resolve<Slot extends string, Props>(
  styles: StylesProp<Slot, Props> | undefined,
  theme: PlocksTheme,
  props: Props
): SlotStyles<Slot> | undefined {
  if (!styles) return undefined;
  return typeof styles === 'function' ? styles(theme, props) : styles;
}

/**
 * Resolves a component's part styles: `theme.components[name].styles` first,
 * then the instance's `styles` prop on top. Returns an object whose keys are
 * the part names; each value is ready to append to that part's style array.
 *
 * ```tsx
 * const slots = useSlotStyles<ButtonStylesNames, ButtonProps>('Button', props.styles, props);
 * <Pressable style={[base.root, style, slots.root]}>
 *   <Text style={[base.label, slots.label]} />
 * </Pressable>
 * ```
 *
 * With neither source set it returns a shared empty object and does no work.
 */
export function useSlotStyles<Slot extends string, Props = Record<string, unknown>>(
  name: string,
  styles: StylesProp<Slot, Props> | undefined,
  props?: Props
): SlotStyles<Slot> {
  const overrides = useContext(ThemeComponentsContext);
  const themeStyles = overrides?.[name]?.styles as StylesProp<Slot, Props> | undefined;
  const needsTheme = typeof styles === 'function' || typeof themeStyles === 'function';
  // Only functions depend on the theme and props; plain objects resolve once.
  const theme = useTheme();
  const themeDep = needsTheme ? theme : null;
  const propsDep = needsTheme ? props : null;

  return useMemo(() => {
    if (!styles && !themeStyles) return EMPTY as SlotStyles<Slot>;
    const fromTheme = resolve(themeStyles, theme, (props ?? {}) as Props);
    const own = resolve(styles, theme, (props ?? {}) as Props);
    if (!fromTheme) return own ?? (EMPTY as SlotStyles<Slot>);
    if (!own) return fromTheme;
    const merged: Record<string, SlotStyle> = { ...fromTheme };
    for (const key in own) {
      const value = own[key as Slot];
      if (value === undefined) continue;
      merged[key] = merged[key] === undefined ? value : ([merged[key], value] as SlotStyle);
    }
    return merged as SlotStyles<Slot>;
    // `theme` / `props` are read only when a function is involved; themeDep and
    // propsDep carry that dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [styles, themeStyles, themeDep, propsDep]);
}
