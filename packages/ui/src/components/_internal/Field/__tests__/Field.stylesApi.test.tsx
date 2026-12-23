import React from 'react';
import { StyleSheet, TextInput } from 'react-native';
import { render, screen } from '@testing-library/react-native';

import { ThemeScope } from '../../../../core/theme/ThemeProvider';
import { Field } from '../Field';

const flat = (element: any) => StyleSheet.flatten(element.props.style);

describe('Field part styles', () => {
  it('applies root, label, description, error and helperText styles', () => {
    const view = render(
      <Field
        testID="root"
        label="Email"
        description="Work address"
        error="Required"
        style={{ marginTop: 9 }}
        styles={{
          root: { marginTop: 1, marginBottom: 2 },
          label: { letterSpacing: 3 },
          description: { letterSpacing: 4 },
          error: { letterSpacing: 5 },
        }}
      >
        <TextInput />
      </Field>
    );
    const root = flat(screen.getByTestId('root'));
    expect(root.marginTop).toBe(9);
    expect(root.marginBottom).toBe(2);
    expect(flat(screen.getByText('Email')).letterSpacing).toBe(3);
    expect(flat(screen.getByText('Work address')).letterSpacing).toBe(4);
    expect(flat(screen.getByText('Required')).letterSpacing).toBe(5);

    view.rerender(
      <Field helperText="Hint" styles={{ helperText: { letterSpacing: 6 } }}>
        <TextInput />
      </Field>
    );
    expect(flat(screen.getByText('Hint')).letterSpacing).toBe(6);
  });

  it('lets labelProps win over styles.label', () => {
    render(
      <Field label="Email" styles={{ label: { letterSpacing: 3 } }} labelProps={{ style: { letterSpacing: 7 } }}>
        <TextInput />
      </Field>
    );
    expect(flat(screen.getByText('Email')).letterSpacing).toBe(7);
  });

  it('fades a disabled field only when the theme sets states.disabledOpacity', () => {
    const plain = render(
      <Field testID="root" label="Email" disabled>
        <TextInput />
      </Field>
    );
    expect(flat(screen.getByTestId('root')).opacity).toBeUndefined();
    plain.unmount();

    render(
      <ThemeScope theme={{ states: { disabledOpacity: 0.4 } }}>
        <Field testID="root" label="Email" disabled>
          <TextInput />
        </Field>
        <Field testID="enabled" label="Name">
          <TextInput />
        </Field>
      </ThemeScope>
    );
    expect(flat(screen.getByTestId('root')).opacity).toBe(0.4);
    expect(flat(screen.getByTestId('enabled')).opacity).toBeUndefined();
    expect(flat(screen.getByText('Email')).color).toBe(flat(screen.getByText('Name')).color);
  });
});
