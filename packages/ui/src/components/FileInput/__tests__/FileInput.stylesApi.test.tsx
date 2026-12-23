import React from 'react';
import { StyleSheet } from 'react-native';
import { render, screen } from '@testing-library/react-native';

import { DEFAULT_THEME } from '../../../core/theme/defaultTheme';
import { ThemeScope } from '../../../core/theme/ThemeProvider';
import { FileInput } from '../FileInput';
import type { FileInputFile, FileInputProps } from '../types';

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

jest.mock('../filePicker', () => ({
  pickFiles: jest.fn(),
  attachFileDropTarget: jest.fn(() => () => {}),
  preventWindowFileDrop: jest.fn(() => () => {}),
  createImagePreview: jest.fn(async () => undefined),
}));

const listed = (name: string): FileInputFile => ({
  file: { uri: `file:///tmp/${name}`, name, size: 10, mimeType: 'text/plain' },
  id: name,
  name,
  size: 10,
  type: 'text/plain',
  status: 'pending',
});
const control = () => screen.getByRole('button', { name: /Choose File/ });

describe('FileInput styles API', () => {
  it('applies instance styles to each part, `style` winning over styles.root', () => {
    render(
      <FileInput
        testID="file"
        label="Resume"
        description="PDF"
        error="Required"
        defaultValue={[listed('a.txt')]}
        style={{ marginTop: 9 }}
        styles={{
          root: { marginTop: 1, marginBottom: 2 },
          label: { letterSpacing: 2 },
          description: { letterSpacing: 3 },
          error: { letterSpacing: 4 },
          control: { borderWidth: 5 },
          controlLabel: { letterSpacing: 6 },
          fileList: { rowGap: 17 },
          file: { borderWidth: 7 },
        }}
      />
    );
    const root = flat(screen.getByTestId('file'));
    expect(root.marginTop).toBe(9);
    expect(root.marginBottom).toBe(2);
    expect(flat(screen.getByText('Resume')).letterSpacing).toBe(2);
    expect(flat(screen.getByText('PDF')).letterSpacing).toBe(3);
    expect(flat(screen.getByText('Required')).letterSpacing).toBe(4);
    expect(flat(control()).borderWidth).toBe(5);
    expect(flat(screen.getByText('Choose File')).letterSpacing).toBe(6);
    const file = closest(screen.getByText('a.txt'), 'borderWidth');
    expect(flat(file).borderWidth).toBe(7);
    expect(flat(closest(file, 'rowGap')).rowGap).toBe(17);
  });

  it('styles the drop zone and the compact button through styles.control', () => {
    const zone = render(<FileInput variant="dropzone" styles={{ control: { borderWidth: 5 } }} />);
    expect(flat(screen.getByRole('button')).borderWidth).toBe(5);
    zone.unmount();
    render(<FileInput variant="compact" styles={{ control: { borderWidth: 6 }, controlLabel: { letterSpacing: 3 } }} />);
    expect(flat(screen.getByRole('button')).borderWidth).toBe(6);
    expect(flat(screen.getByText('Upload')).letterSpacing).toBe(3);
  });

  it('reads theme.components.FileInput.styles under the instance styles', () => {
    render(
      <ThemeScope theme={{ components: { FileInput: { styles: { control: { borderWidth: 4, borderStyle: 'dashed' } } } } }}>
        <FileInput styles={{ control: { borderWidth: 6 } }} />
      </ThemeScope>
    );
    expect(flat(control()).borderStyle).toBe('dashed');
    expect(flat(control()).borderWidth).toBe(6);
  });

  it('calls the function form with the theme and the props', () => {
    const styles = (_theme: unknown, props: FileInputProps) => ({ control: { borderWidth: props.required ? 3 : 1 } });
    render(<FileInput required styles={styles} />);
    expect(flat(control()).borderWidth).toBe(3);
  });

  it('dims the control when disabled unless the theme sets states.disabledOpacity', () => {
    const plain = render(<FileInput testID="file" label="Resume" disabled />);
    expect(flat(control()).opacity).toBe(0.5);
    expect(flat(screen.getByTestId('file')).opacity).toBeUndefined();
    plain.unmount();

    const faded = render(
      <ThemeScope theme={FADE}>
        <FileInput testID="file" label="Resume" disabled />
      </ThemeScope>
    );
    expect(flat(control()).opacity).toBeUndefined();
    expect(flat(screen.getByText('Resume')).color).toBe(DEFAULT_THEME.text.primary);
    expect(flat(screen.getByTestId('file')).opacity).toBe(0.4);
    expect(dims(faded.toJSON())).toEqual([0.4]);
  });

  it('keeps dimming a read-only control, which the field root does not fade', () => {
    const view = render(
      <ThemeScope theme={FADE}>
        <FileInput testID="file" label="Resume" readOnly />
      </ThemeScope>
    );
    expect(flat(control()).opacity).toBe(0.5);
    expect(dims(view.toJSON())).toEqual([0.5]);
  });
});
