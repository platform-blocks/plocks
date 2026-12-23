import React from 'react';
import { render as rtlRender, screen } from '@testing-library/react';

import { PlocksProvider } from '../../../core/theme/PlocksProvider';
import { Stat } from '../Stat';

const render = (ui: React.ReactElement) => rtlRender(<PlocksProvider>{ui}</PlocksProvider>);

/** The text assistive technology gets: everything outside aria-hidden subtrees. */
function accessibleText(element: HTMLElement): string {
  const copy = element.cloneNode(true) as HTMLElement;
  copy.querySelectorAll('[aria-hidden="true"]').forEach((node) => node.remove());
  return copy.textContent ?? '';
}

describe('Stat (react-native-web DOM)', () => {
  it('reads as one sentence; the visual parts are hidden from assistive technology', () => {
    render(
      <Stat testID="stat" label="Revenue" value={1234} prefix="$" thousandSeparator diff={12} diffLabel="vs last month" />
    );
    const root = screen.getByTestId('stat');
    expect(root.getAttribute('role')).toBe('group');
    expect(accessibleText(root)).toBe('Revenue: $1,234, up 12% vs last month');
    // Still on screen for sighted users.
    expect(screen.getByText('$1,234')).toBeTruthy();
    expect(screen.getByText('vs last month')).toBeTruthy();
  });

  it('reads the animated value once, not its digit strips', () => {
    render(<Stat testID="stat" label="Users" value={420} animate />);
    expect(accessibleText(screen.getByTestId('stat'))).toBe('Users: 420');
  });

  it('marks the stat busy while loading and renders no values', () => {
    render(<Stat testID="stat" loading label="Revenue" value={1234} />);
    const root = screen.getByTestId('stat');
    expect(root.getAttribute('aria-busy')).toBe('true');
    expect(screen.queryByText('1234')).toBeNull();
  });

  it('leaves compound children in the accessibility tree, with the diff as a phrase', () => {
    render(
      <Stat testID="stat">
        <Stat.Label>Rating</Stat.Label>
        <Stat.Value value={4.8} />
        <Stat.Diff value={-2} label="this week" />
      </Stat>
    );
    expect(accessibleText(screen.getByTestId('stat'))).toBe('Rating4.8down 2% this week');
  });

  it('aligns the content', () => {
    render(<Stat testID="stat" align="center" label="Revenue" value={1} />);
    expect(screen.getByTestId('stat').style.alignItems).toBe('center');
    expect(screen.getByText('1').style.textAlign).toBe('center');
  });
});
