import React from 'react';
import { render as rtlRender, screen } from '@testing-library/react';

import { PlocksProvider } from '../../../core/theme/PlocksProvider';
import { FileSize } from '../FileSize';

const render = (ui: React.ReactElement) => rtlRender(<PlocksProvider>{ui}</PlocksProvider>);

describe('FileSize (react-native-web DOM)', () => {
  it('renders the formatted size as text and forwards a ref', () => {
    const ref = React.createRef<unknown>();
    render(<FileSize ref={ref as never} testID="size" value={1_500_000} />);
    expect(screen.getByTestId('size').textContent).toBe('1.5 MB');
    expect(ref.current).toBe(screen.getByTestId('size'));
  });

  it('renders the element Text is asked for', () => {
    render(<FileSize testID="size" value={2048} binary as="span" />);
    const node = screen.getByTestId('size');
    expect(node.tagName).toBe('SPAN');
    expect(node.textContent).toBe('2 KiB');
  });
});
