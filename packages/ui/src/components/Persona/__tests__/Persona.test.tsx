import React from 'react';
import { Text as RNText } from 'react-native';
import { fireEvent, render } from '@testing-library/react-native';

import { Avatar } from '../../Avatar';
import { Indicator } from '../../Indicator';
import { Persona } from '../Persona';
import { getInitials, getPresenceLabel } from '../presence';

const flat = (style: unknown) => Object.assign({}, ...[style].flat(Infinity).filter(Boolean));

describe('getInitials', () => {
  it('takes the first and last word', () => {
    expect(getInitials('Ada Lovelace')).toBe('AL');
    expect(getInitials('  ada   king   lovelace ')).toBe('AL');
    expect(getInitials('Cher')).toBe('C');
    expect(getInitials('')).toBe('');
    expect(getInitials(undefined as unknown as string)).toBe('');
  });

  it('does not split a surrogate pair', () => {
    expect(getInitials('😀 Smile')).toBe('😀S');
  });
});

describe('getPresenceLabel', () => {
  it('names each status and out of office', () => {
    expect(getPresenceLabel({ status: 'do-not-disturb', outOfOffice: false })).toBe('Do not disturb');
    expect(getPresenceLabel({ status: 'away', outOfOffice: true })).toBe('Away, out of office');
  });
});

describe('Persona', () => {
  it('renders the name and every text line', () => {
    const api = render(
      <Persona name="Ada Lovelace" secondaryText="Engineer" tertiaryText="London" quaternaryText="UTC+0" />
    );
    for (const text of ['Ada Lovelace', 'Engineer', 'London', 'UTC+0']) {
      expect(api.getByText(text)).toBeTruthy();
    }
  });

  it('derives initials from the name', () => {
    const api = render(<Persona name="Ada Lovelace" />);
    expect(api.getByText('AL')).toBeTruthy();
  });

  it('uses the avatar config', () => {
    const api = render(<Persona name="Ada Lovelace" avatar={{ initials: 'X', color: '#123456' }} size="lg" />);
    expect(api.getByText('X')).toBeTruthy();
    expect(api.queryByText('AL')).toBeNull();
    const avatar = api.UNSAFE_getByType(Avatar);
    expect(avatar.props.bg).toBe('#123456');
    expect(avatar.props.size).toBe('lg');
  });

  it('passes a picture to the avatar', () => {
    const api = render(<Persona name="Ada Lovelace" avatar={{ src: 'https://example.com/a.png' }} />);
    expect(api.UNSAFE_getByType(Avatar).props.src).toBe('https://example.com/a.png');
  });

  it('renders a custom avatar element as given', () => {
    const api = render(<Persona name="Ada Lovelace" avatar={<RNText>CUSTOM</RNText>} />);
    expect(api.getByText('CUSTOM')).toBeTruthy();
    expect(api.UNSAFE_queryByType(Avatar)).toBeNull();
  });

  it('shows no presence dot by default', () => {
    const api = render(<Persona name="Ada Lovelace" />);
    expect(api.UNSAFE_queryByType(Indicator)).toBeNull();
  });

  it.each([
    ['available', 'Available'],
    ['away', 'Away'],
    ['busy', 'Busy'],
    ['do-not-disturb', 'Do not disturb'],
    ['offline', 'Offline'],
    ['unknown', 'Unknown'],
  ] as const)('labels the %s presence dot', (presence, label) => {
    const api = render(<Persona name="Ada Lovelace" presence={presence} />);
    expect(api.getByLabelText(label)).toBeTruthy();
  });

  it('draws out of office hollow and says so', () => {
    const solid = render(<Persona name="A" presence="available" />);
    const hollow = render(<Persona name="A" presence={{ status: 'available', outOfOffice: true }} />);
    const solidDot = flat(solid.getByLabelText('Available').props.style);
    const hollowDot = flat(hollow.getByLabelText('Available, out of office').props.style);
    // The status color moves from the fill to the ring.
    expect(hollowDot.borderColor).toBe(solidDot.backgroundColor);
    expect(hollowDot.backgroundColor).not.toBe(solidDot.backgroundColor);
  });

  it('tells busy and do-not-disturb apart by more than color', () => {
    const busy = render(<Persona name="A" presence="busy" />);
    const dnd = render(<Persona name="A" presence="do-not-disturb" />);
    expect(busy.getByLabelText('Busy').children).toHaveLength(0);
    expect(dnd.getByLabelText('Do not disturb').children).toHaveLength(1);
  });

  it('falls back to unknown for an unrecognised status', () => {
    const api = render(<Persona name="A" presence={'on-holiday' as never} />);
    expect(api.getByLabelText('Unknown')).toBeTruthy();
  });

  it('lets presenceLabel replace the default label', () => {
    const api = render(<Persona name="A" presence="away" presenceLabel="Abwesend" />);
    expect(api.getByLabelText('Abwesend')).toBeTruthy();
    expect(api.queryByLabelText('Away')).toBeNull();
  });

  it('is not a button without onPress', () => {
    const api = render(<Persona name="Ada Lovelace" />);
    expect(api.queryByRole('button')).toBeNull();
  });

  it('is a named button with onPress', () => {
    const onPress = jest.fn();
    const api = render(<Persona name="Ada Lovelace" secondaryText="Engineer" presence="busy" onPress={onPress} />);
    const button = api.getByRole('button', { name: 'Ada Lovelace, Engineer, Busy' });
    fireEvent.press(button);
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('does not press while disabled', () => {
    const onPress = jest.fn();
    const api = render(<Persona name="Ada Lovelace" onPress={onPress} disabled />);
    fireEvent.press(api.getByRole('button'));
    expect(onPress).not.toHaveBeenCalled();
  });

  it('lays the text out after, before or below the avatar', () => {
    const directionOf = (textPosition: 'after' | 'before' | 'below') => {
      const api = render(<Persona name="Ada Lovelace" textPosition={textPosition} testID="p" />);
      const core = api.getByTestId('p').children[0] as unknown as { props: { style: unknown } };
      return flat(core.props.style).flexDirection;
    };
    expect(directionOf('after')).toBe('row');
    expect(directionOf('before')).toBe('row-reverse');
    expect(directionOf('below')).toBe('column');
  });

  it('aligns text by position unless textAlign says otherwise', () => {
    const alignOf = (ui: React.ReactElement) => flat(render(ui).getByText('Ada').props.style).textAlign;
    expect(alignOf(<Persona name="Ada" />)).toBe('left');
    expect(alignOf(<Persona name="Ada" textPosition="before" />)).toBe('right');
    expect(alignOf(<Persona name="Ada" textPosition="below" />)).toBe('center');
    expect(alignOf(<Persona name="Ada" textPosition="below" textAlign="start" />)).toBe('left');
  });

  it('renders the right section and node text lines', () => {
    const api = render(
      <Persona name="Ada" secondaryText={<RNText>NODE</RNText>} rightSection={<RNText>MENU</RNText>} />
    );
    expect(api.getByText('NODE')).toBeTruthy();
    expect(api.getByText('MENU')).toBeTruthy();
  });
});
