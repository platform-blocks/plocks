import React from 'react';
import { Text } from 'react-native';
import { render } from '@testing-library/react-native';

import { Avatar } from '../Avatar';
import { AvatarGroup } from '../AvatarGroup';

const avatars = ['AA', 'BB', 'CC', 'DD', 'EE'].map((initials) => (
  <Avatar key={initials} fallback={initials} accessibilityLabel={initials} />
));

describe('AvatarGroup', () => {
  it('renders every avatar without a limit', () => {
    const view = render(<AvatarGroup>{avatars}</AvatarGroup>);
    expect(view.getByText('EE')).toBeTruthy();
    expect(view.queryByLabelText(/more$/)).toBeNull();
  });

  it('limit: shows the first avatars and a "+N" avatar named "N more"', () => {
    const view = render(<AvatarGroup limit={2}>{avatars}</AvatarGroup>);
    expect(view.getByText('AA')).toBeTruthy();
    expect(view.getByText('BB')).toBeTruthy();
    expect(view.queryByText('CC')).toBeNull();
    expect(view.getByText('+3')).toBeTruthy();
    expect(view.getByLabelText('3 more')).toBeTruthy();
  });

  it('renderSurplus replaces the "+N" avatar and receives the hidden avatars', () => {
    const renderSurplus = jest.fn((count: number) => <Text>{`and ${count} others`}</Text>);
    const view = render(
      <AvatarGroup limit={2} renderSurplus={renderSurplus}>
        {avatars}
      </AvatarGroup>
    );
    expect(view.getByText('and 3 others')).toBeTruthy();
    expect(view.queryByText('+3')).toBeNull();
    const [count, hidden] = renderSurplus.mock.calls[0] as unknown as [number, React.ReactElement<{ fallback: string }>[]];
    expect(count).toBe(3);
    expect(hidden.map((element) => element.props.fallback)).toEqual(['CC', 'DD', 'EE']);
  });

  it('does not call renderSurplus when nothing is hidden', () => {
    const renderSurplus = jest.fn(() => null);
    render(
      <AvatarGroup limit={5} renderSurplus={renderSurplus}>
        {avatars}
      </AvatarGroup>
    );
    expect(renderSurplus).not.toHaveBeenCalled();
  });
});
