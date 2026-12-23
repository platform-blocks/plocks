import { TreemapChart } from '@plocks/charts';

import { REVENUE } from './data';

export function Demo() {
  return <TreemapChart title="Revenue by product" data={REVENUE} valueFormatter={(value) => `$${value}M`} />;
}
