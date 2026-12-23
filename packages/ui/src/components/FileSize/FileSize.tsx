import React, { useMemo } from 'react';
import type { Text as RNText } from 'react-native';

import { factory } from '../../core/factory';
import { Text } from '../Text';
import { formatBytes } from './formatBytes';
import type { FileSizeProps } from './types';

/**
 * A byte count rendered as a human-readable size (`1.45 kB`). A thin wrapper
 * over `Text`: every `Text` prop (`size`, `c`, `fw`, spacing, …) applies. Use
 * `formatBytes` directly when only the string is needed.
 */
export const FileSize = factory<{ props: FileSizeProps; ref: RNText }>((props, ref) => {
  const { value, decimals, binary, locale, unitDisplay, ...textProps } = props;
  // A locale array is usually an inline literal; key the memo on its contents.
  const localeKey = Array.isArray(locale) ? locale.join(',') : locale;
  const formatted = useMemo(
    () => formatBytes(value, { decimals, binary, locale: localeKey?.includes(',') ? localeKey.split(',') : localeKey, unitDisplay }),
    [value, decimals, binary, localeKey, unitDisplay]
  );
  return <Text ref={ref} {...textProps}>{formatted}</Text>;
}, { displayName: 'FileSize' });
