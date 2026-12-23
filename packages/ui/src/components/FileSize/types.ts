import type { TextProps } from '../Text';
import type { FormatBytesOptions } from './formatBytes';

export interface FileSizeProps extends Omit<TextProps, 'value' | 'children' | 'tx' | 'txParams'>, FormatBytesOptions {
  /** Size in bytes. `NaN` and `±Infinity` render as `0 B`. */
  value: number;
}
