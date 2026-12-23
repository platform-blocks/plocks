import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { Text, useTheme, useTilt } from '@plocks/ui';

export function Demo() {
  const theme = useTheme();
  const { ref, handlers, roll, tilt } = useTilt();
  const style = useAnimatedStyle(() => ({
    transform: [
      { perspective: 600 },
      { rotateY: `${roll.value * 20}deg` },
      { rotateX: `${-tilt.value * 20}deg` },
    ],
  }));

  return (
    <Animated.View
      ref={ref}
      {...handlers}
      style={[{ width: 200, height: 120, borderRadius: 12, borderWidth: 1, borderColor: theme.backgrounds.border, alignItems: 'center', justifyContent: 'center' }, style]}
    >
      <Text fw="semibold">Move over me</Text>
    </Animated.View>
  );
}
