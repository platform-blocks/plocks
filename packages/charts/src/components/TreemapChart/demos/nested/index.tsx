import { TreemapChart } from '@plocks/charts';

import { DISK_USAGE } from './data';

export function Demo() {
  return (
    <TreemapChart
      data={DISK_USAGE}
      padding={3}
      valueFormatter={(value) => `${value} GB`}
      legend={{ show: true }}
      h={360}
    />
  );
}
