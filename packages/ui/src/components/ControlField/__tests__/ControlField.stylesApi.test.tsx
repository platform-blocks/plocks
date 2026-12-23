import React from 'react';
import { StyleSheet } from 'react-native';
import { render, screen } from '@testing-library/react-native';

import { DEFAULT_THEME } from '../../../core/theme/defaultTheme';
import { ThemeScope } from '../../../core/theme/ThemeProvider';
import { ControlField } from '../ControlField';
import type { ControlFieldProps } from '../types';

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

const row = () => screen.getByTestId('field');

describe('ControlField styles API', () => {
  it('applies instance styles to each part, `style` winning over styles.control', () => {
    const { toJSON } = render(
      <ControlField
        testID="field"
        variant="checkbox"
        label="Notifications"
        description="Email me"
        error="Required"
        mt={9}
        style={{ paddingTop: 9 }}
        styles={{
          root: { marginTop: 1, marginBottom: 2 },
          control: { paddingTop: 1, paddingBottom: 2 },
          label: { letterSpacing: 2 },
          description: { letterSpacing: 3 },
          error: { letterSpacing: 4 },
          indicator: { marginStart: 5 },
        }}
      />
    );
    const root = flat(toJSON() as Json);
    expect(root.marginTop).toBe(9);
    expect(root.marginBottom).toBe(2);
    expect(flat(row()).paddingTop).toBe(9);
    expect(flat(row()).paddingBottom).toBe(2);
    expect(flat(screen.getByText('Notifications')).letterSpacing).toBe(2);
    expect(flat(screen.getByText('Email me')).letterSpacing).toBe(3);
    expect(flat(screen.getByText('Required')).letterSpacing).toBe(4);
    expect(withStyle(toJSON(), 'marginStart').filter((node) => flat(node).marginStart === 5)).toHaveLength(1);
  });

  it('styles the compound parts', () => {
    const { toJSON } = render(
      <ControlField
        testID="field"
        error
        styles={{ label: { letterSpacing: 2 }, description: { letterSpacing: 3 }, error: { letterSpacing: 4 }, indicator: { marginStart: 5 } }}
      >
        <ControlField.Label>Wi-Fi</ControlField.Label>
        <ControlField.Description>Home network</ControlField.Description>
        <ControlField.Indicator />
        <ControlField.Error>Offline</ControlField.Error>
      </ControlField>
    );
    expect(flat(screen.getByText('Wi-Fi')).letterSpacing).toBe(2);
    expect(flat(screen.getByText('Home network')).letterSpacing).toBe(3);
    expect(flat(screen.getByText('Offline')).letterSpacing).toBe(4);
    expect(withStyle(toJSON(), 'marginStart').filter((node) => flat(node).marginStart === 5)).toHaveLength(1);
  });

  it('reads theme.components.ControlField.styles under the instance styles', () => {
    render(
      <ThemeScope theme={{ components: { ControlField: { styles: { control: { borderWidth: 4, borderStyle: 'dashed' } } } } }}>
        <ControlField testID="field" label="Wi-Fi" styles={{ control: { borderWidth: 6 } }} />
      </ThemeScope>
    );
    expect(flat(row()).borderStyle).toBe('dashed');
    expect(flat(row()).borderWidth).toBe(6);
  });

  it('calls the function form with the theme and the props', () => {
    const styles = (_theme: unknown, props: ControlFieldProps) => ({ control: { borderWidth: props.required ? 3 : 1 } });
    render(<ControlField testID="field" label="Wi-Fi" required styles={styles} />);
    expect(flat(row()).borderWidth).toBe(3);
  });

  it.each(['switch', 'checkbox', 'radio'] as const)(
    'dims a disabled %s row once, at states.disabledOpacity when the theme sets it',
    (variant) => {
      const plain = render(<ControlField testID="field" variant={variant} label="Wi-Fi" disabled />);
      expect(flat(row()).opacity).toBe(0.6);
      expect(flat(screen.getByText('Wi-Fi')).color).toBe(DEFAULT_THEME.text.disabled);
      plain.unmount();

      const faded = render(
        <ThemeScope theme={FADE}>
          <ControlField testID="field" variant={variant} label="Wi-Fi" disabled />
        </ThemeScope>
      );
      expect(flat(row()).opacity).toBe(0.4);
      expect(flat(screen.getByText('Wi-Fi')).color).toBe(DEFAULT_THEME.text.primary);
      expect(dims(faded.toJSON())).toEqual([0.4]);
    }
  );

  it('keeps the compound label in its enabled color under states.disabledOpacity', () => {
    const faded = render(
      <ThemeScope theme={FADE}>
        <ControlField testID="field" disabled>
          <ControlField.Label>Wi-Fi</ControlField.Label>
          <ControlField.Indicator />
        </ControlField>
      </ThemeScope>
    );
    expect(flat(screen.getByText('Wi-Fi')).color).toBe(DEFAULT_THEME.text.primary);
    expect(dims(faded.toJSON())).toEqual([0.4]);
  });
});
