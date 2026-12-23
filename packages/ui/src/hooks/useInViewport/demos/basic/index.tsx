import { ScrollView, View } from 'react-native';
import { Badge, Block, Text, useInViewport } from '@plocks/ui';

export function Demo() {
  const { ref, inViewport, check } = useInViewport();

  return (
    <Block>
      <Badge c={inViewport ? 'success' : 'gray'}>{inViewport ? 'In viewport' : 'Out of viewport'}</Badge>
      <ScrollView style={{ height: 160 }} onScroll={check} scrollEventThrottle={100}>
        <Block h={260} />
        <View ref={ref}>
          <Block bg="surface" p="lg" radius="md">
            <Text>Scroll me in and out of view</Text>
          </Block>
        </View>
        <Block h={260} />
      </ScrollView>
    </Block>
  );
}
