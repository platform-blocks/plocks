import { Avatar, AvatarGroup, Badge } from '@plocks/ui';

const TEAM = ['SJ', 'MC', 'ER', 'DL', 'KP', 'TW'];

export function Demo() {
  return (
    <AvatarGroup
      limit={3}
      bordered={false}
      spacing={4}
      renderSurplus={(count) => <Badge variant="light">{`${count} others`}</Badge>}
    >
      {TEAM.map((initials) => (
        <Avatar key={initials} fallback={initials} />
      ))}
    </AvatarGroup>
  );
}
