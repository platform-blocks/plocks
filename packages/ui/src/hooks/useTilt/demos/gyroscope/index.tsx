import { useState } from 'react';
import { View } from 'react-native';
import { Text, useTheme, useTilt } from '@plocks/ui';

export function Demo() {
  const theme = useTheme();
  const [values, setValues] = useState({ roll: 0, tilt: 0 });
  const { ref, handlers } = useTilt({ gyroscope: true, onChange: setValues });

  return (
    <View ref={ref} {...handlers} style={{ width: 200, height: 120, borderRadius: 12, borderWidth: 1, borderColor: theme.backgrounds.border, alignItems: 'center', justifyContent: 'center' }}>
      <Text ff="monospace">roll {values.roll.toFixed(2)}</Text>
      <Text ff="monospace">tilt {values.tilt.toFixed(2)}</Text>
    </View>
  );
}
