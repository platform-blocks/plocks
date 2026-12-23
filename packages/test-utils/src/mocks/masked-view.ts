/**
 * @react-native-masked-view/masked-view for tests: renders its children in a
 * `View` and drops the mask.
 */
import React from 'react';
import { View } from 'react-native';
import type { ViewProps } from 'react-native';

interface MaskedViewProps extends ViewProps {
  maskElement?: React.ReactElement;
  children?: React.ReactNode;
}

function MaskedView({ maskElement: _maskElement, children, ...rest }: MaskedViewProps) {
  return React.createElement(View, rest, children);
}

export default MaskedView;
export { MaskedView };
