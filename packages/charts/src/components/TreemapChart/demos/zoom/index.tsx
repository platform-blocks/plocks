import { TreemapChart } from '@plocks/charts';

import { DISK_USAGE } from './data';

export function Demo() {
  return <TreemapChart data={DISK_USAGE} zoomOnClick valueFormatter={(value) => `${value} GB`} h={360} />;
}
