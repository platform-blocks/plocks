import React from 'react';
import { StyleSheet } from 'react-native';
import { configure, render, screen } from '@testing-library/react-native';

import { DEFAULT_THEME } from '../../../core/theme/defaultTheme';
import { ThemeScope } from '../../../core/theme/ThemeProvider';
import { Rating } from '../Rating';
import type { RatingProps } from '../types';

type Json = { type?: string; props?: { style?: unknown; testID?: string }; children?: unknown[] };
const flat = (node: any) =>
  (StyleSheet.flatten(typeof node?.props?.style === 'function' ? node.props.style({ pressed: false }) : node?.props?.style) ||
    {}) as Record<string, any>;
/** Every node of a rendered JSON tree whose flattened style has `key`. */
const withStyle = (node: unknown, key: string): Json[] => {
  if (!node || typeof node !== 'object') return [];
  if (Array.isArray(node)) return node.flatMap((child) => withStyle(child, key));
  const json = node as Json;
  return [...(flat(json)[key] !== undefined ? [json] : []), ...(json.children ?? []).flatMap((c) => withStyle(c, key))];
};
/** Opacities below 1 anywhere in the tree (what dims the component). */
const dims = (tree: unknown) => withStyle(tree, 'opacity').map((node) => flat(node).opacity).filter((value) => value < 1);
/** The nearest ancestor (or the node itself) whose flattened style has `key`. */
const closest = (node: any, key: string) => {
  let current = node;
  while (current && flat(current)[key] === undefined) current = current.parent;
  return current;
};
const FADE = { states: { disabledOpacity: 0.4 } };

// The label block is hidden from native screen readers (the control carries its text).
configure({ defaultIncludeHiddenElements: true });

const row = () => screen.getByTestId('rating');

describe('Rating styles API', () => {
  it('applies instance styles to each part, `style` winning over styles.root', () => {
    const { toJSON } = render(
      <Rating
        testID="rating"
        label="Quality"
        description="Overall"
        error="Required"
        style={{ marginTop: 9 }}
        styles={{
          root: { marginTop: 1, marginBottom: 2 },
          body: { columnGap: 13 },
          label: { letterSpacing: 2 },
          description: { letterSpacing: 3 },
          error: { letterSpacing: 4 },
          control: { borderWidth: 5 },
          item: { paddingTop: 6 },
        }}
      />
    );
    const root = flat(toJSON() as Json);
    expect(root.marginTop).toBe(9);
    expect(root.marginBottom).toBe(2);
    expect(withStyle(toJSON(), 'columnGap')).toHaveLength(1);
    expect(flat(screen.getByText('Quality')).letterSpacing).toBe(2);
    expect(flat(screen.getByText('Overall')).letterSpacing).toBe(3);
    expect(flat(screen.getByText('Required')).letterSpacing).toBe(4);
    expect(flat(row()).borderWidth).toBe(5);
    expect(withStyle(toJSON(), 'paddingTop').filter((node) => flat(node).paddingTop === 6)).toHaveLength(5);
  });

  it('reads theme.components.Rating.styles under the instance styles', () => {
    render(
      <ThemeScope theme={{ components: { Rating: { styles: { control: { borderWidth: 4, borderStyle: 'dashed' } } } } }}>
        <Rating testID="rating" styles={{ control: { borderWidth: 6 } }} />
      </ThemeScope>
    );
    expect(flat(row()).borderStyle).toBe('dashed');
    expect(flat(row()).borderWidth).toBe(6);
  });

  it('calls the function form with the theme and the props', () => {
    const styles = (_theme: unknown, props: RatingProps) => ({ control: { borderWidth: props.count === 3 ? 3 : 1 } });
    render(<Rating testID="rating" count={3} styles={styles} />);
    expect(flat(row()).borderWidth).toBe(3);
  });

  it('dims the stars when disabled unless the theme sets states.disabledOpacity', () => {
    const plain = render(<Rating testID="rating" label="Quality" disabled />);
    expect(flat(row()).opacity).toBe(0.5);
    expect(flat(plain.toJSON() as Json).opacity).toBeUndefined();
    plain.unmount();

    const faded = render(
      <ThemeScope theme={FADE}>
        <Rating testID="rating" label="Quality" disabled />
      </ThemeScope>
    );
    expect(flat(row()).opacity).toBe(1);
    expect(flat(screen.getByText('Quality')).color).toBe(DEFAULT_THEME.text.primary);
    expect(flat(faded.toJSON() as Json).opacity).toBe(0.4);
    expect(dims(faded.toJSON())).toEqual([0.4]);
  });
});
