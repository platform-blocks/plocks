import { View } from 'react-native';
import { Badge, Block, Input, useFocusWithin } from '@plocks/ui';

export function Demo() {
  const { ref, handlers, focused } = useFocusWithin();

  return (
    <Block>
      <Badge c={focused ? 'primary' : 'gray'}>{focused ? 'Focus inside' : 'Focus outside'}</Badge>
      <View ref={ref} {...handlers}>
        <Block>
          <Input label="First name" />
          <Input label="Last name" />
        </Block>
      </View>
    </Block>
  );
}
