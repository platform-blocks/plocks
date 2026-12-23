import React from 'react';
import { StyleSheet } from 'react-native';
import { render, screen } from '@testing-library/react-native';

import { DEFAULT_THEME } from '../../../core/theme/defaultTheme';
import { ThemeScope } from '../../../core/theme/ThemeProvider';
import { Form } from '..';
import type { FormFieldProps } from '../types';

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

describe('Form.Field styles API', () => {
  it('applies instance styles to each part, `style` winning over styles.root', () => {
    render(
      <Form.Field
        testID="field"
        label="Email"
        description="Work address"
        error="Required"
        style={{ marginTop: 9 }}
        styles={{
          root: { marginTop: 1, marginBottom: 2 },
          label: { letterSpacing: 2 },
          description: { letterSpacing: 3 },
          error: { letterSpacing: 4 },
        }}
      >
        <Form.Input placeholder="you@example.com" />
      </Form.Field>
    );
    const root = flat(screen.getByTestId('field'));
    expect(root.marginTop).toBe(9);
    expect(root.marginBottom).toBe(2);
    expect(flat(screen.getByText('Email')).letterSpacing).toBe(2);
    expect(flat(screen.getByText('Work address')).letterSpacing).toBe(3);
    expect(flat(screen.getByText('Required')).letterSpacing).toBe(4);
  });

  it('styles the helper text, and the root of a field without a frame', () => {
    const framed = render(
      <Form.Field label="Email" helperText="Hint" styles={{ helperText: { letterSpacing: 5 } }}>
        <Form.Input />
      </Form.Field>
    );
    expect(flat(screen.getByText('Hint')).letterSpacing).toBe(5);
    framed.unmount();
    render(
      <Form.Field testID="field" styles={{ root: { marginBottom: 2 } }}>
        <Form.Input />
      </Form.Field>
    );
    expect(flat(screen.getByTestId('field')).marginBottom).toBe(2);
  });

  it('reads theme.components.FormField.styles under the instance styles', () => {
    render(
      <ThemeScope theme={{ components: { FormField: { styles: { label: { letterSpacing: 1, textTransform: 'uppercase' } } } } }}>
        <Form.Field label="Email" styles={{ label: { letterSpacing: 5 } }}>
          <Form.Input />
        </Form.Field>
      </ThemeScope>
    );
    expect(flat(screen.getByText('Email')).textTransform).toBe('uppercase');
    expect(flat(screen.getByText('Email')).letterSpacing).toBe(5);
  });

  it('calls the function form with the theme and the props', () => {
    const styles = (_theme: unknown, props: FormFieldProps) => ({ label: { letterSpacing: props.required ? 3 : 1 } });
    render(
      <Form.Field label="Email" required styles={styles}>
        <Form.Input />
      </Form.Field>
    );
    expect(flat(screen.getByText(/Email/)).letterSpacing).toBe(3);
  });

  it('passes Form.Input styles through to the input', () => {
    render(<Form.Input label="Name" styles={{ label: { letterSpacing: 7 } }} />);
    expect(flat(screen.getByText('Name')).letterSpacing).toBe(7);
  });

  it('fades a disabled field once under states.disabledOpacity', () => {
    const plain = render(
      <Form disabled>
        <Form.Field name="email" label="Email">
          <Form.Input />
        </Form.Field>
      </Form>
    );
    expect(flat(screen.getByText('Email')).color).toBe(DEFAULT_THEME.text.disabled);
    expect(dims(plain.toJSON())).toEqual([]);
    plain.unmount();

    const faded = render(
      <ThemeScope theme={FADE}>
        <Form disabled>
          <Form.Field name="email" label="Email">
            <Form.Input />
          </Form.Field>
        </Form>
      </ThemeScope>
    );
    expect(flat(screen.getByText('Email')).color).toBe(DEFAULT_THEME.text.primary);
    expect(dims(faded.toJSON())).toEqual([0.4]);
  });
});
