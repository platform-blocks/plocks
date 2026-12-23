import React from 'react';
import { BarChart, LineChart, SparklineChart } from '@plocks/charts';

import { renderWithPlocks, screen } from '@plocks/test-utils/native';

// The add-on packages animate SVG through `useAnimatedProps` and
// `createAnimatedComponent`, which @plocks/ui itself never touches.
describe('add-on packages on the setup module (native)', () => {
  it('renders @plocks/charts components', () => {
    renderWithPlocks(
      <>
        <SparklineChart testID="spark" data={[1, 4, 2, 8, 5]} w={120} h={40} />
        <LineChart testID="line" w={300} h={200} data={[{ x: 0, y: 1 }, { x: 1, y: 3 }, { x: 2, y: 2 }]} />
        <BarChart testID="bar" w={300} h={200} data={[{ category: 'A', value: 3 }, { category: 'B', value: 5 }]} />
      </>,
      { colorScheme: 'dark' }
    );
    expect(screen.toJSON()).toBeTruthy();
    expect(screen.UNSAFE_root.findAll((node) => String(node.type) === 'RNSVGPath').length).toBeGreaterThan(0);
  });
});
